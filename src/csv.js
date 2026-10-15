import { BILLING_CYCLES, STATUSES, billingCycleOf, statusOf, validateSubscription } from "./utils";

export const CSV_COLUMNS = ["name", "type", "price", "billingCycle", "renewalDate", "status"];
export const MAX_IMPORT_ROWS = 500; // matches the backend's limit

// Spreadsheets run cells starting with these as formulas, so a subscription named
// "=HYPERLINK(...)" could do something when the export is opened. Prefixing an apostrophe makes
// it plain text; import strips it again.
const FORMULA_START = /^[=+\-@\t\r]/;

const escapeCell = (value) => {
  let text = value == null ? "" : String(value);
  if (FORMULA_START.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// One row per subscription, with a header row. Dates stay as stored, and the price is a plain
// number (no currency symbol or thousands separator) so it round-trips.
export const toCsv = (subs) =>
  [
    CSV_COLUMNS.join(","),
    ...subs.map((s) =>
      [
        s.name,
        s.type ?? "",
        Number(s.price) || 0,
        billingCycleOf(s),
        s.renewalDate ?? "",
        statusOf(s),
      ]
        .map(escapeCell)
        .join(","),
    ),
  ].join("\r\n") + "\r\n";

// RFC 4180 parsing: quoted fields may contain commas, newlines and doubled quotes. Handles CRLF
// and LF line endings and a leading byte-order mark (Excel adds one). Blank lines are dropped.
export const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const input = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && input[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
};

const unescapeCell = (value) => (/^'[=+\-@\t\r]/.test(value) ? value.slice(1) : value);

// "₹1,499.00" or " 649 " → "1499.00" / "649"; anything else is left for validation to reject.
const cleanPrice = (value) => value.replace(/[₹,\s]/g, "");

const matchOption = (options, value, fallback) => {
  const v = value.trim().toUpperCase();
  if (v === "") return fallback;
  return options.some((o) => o.value === v) ? v : null;
};

const duplicateKey = (sub) =>
  `${(sub.name || "").trim().toLowerCase()}|${(sub.type || "").trim().toLowerCase()}`;

/**
 * Turns parsed CSV rows into subscriptions ready to import, plus what was wrong.
 *
 * Columns are matched by header name (any order, any case); only name and price are required.
 * Rows that match an existing subscription (same name and type, ignoring case), or an earlier
 * row in the file, are skipped as duplicates so importing the same file twice is harmless.
 *
 * Returns { items, errors: [{ row, message }], duplicates: [name], fatal } where `row` is the
 * 1-based line number in the file and `fatal` explains why nothing can be imported.
 */
export const prepareImport = (rows, existing = []) => {
  const result = { items: [], errors: [], duplicates: [], fatal: null };
  if (rows.length === 0) return { ...result, fatal: "The file is empty." };

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = Object.fromEntries(CSV_COLUMNS.map((c) => [c, header.indexOf(c.toLowerCase())]));
  const missing = ["name", "price"].filter((c) => col[c] === -1);
  if (missing.length > 0) {
    return {
      ...result,
      fatal: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. The first row must be a header such as: ${CSV_COLUMNS.join(",")}`,
    };
  }

  const dataRows = rows.slice(1);
  if (dataRows.length === 0) return { ...result, fatal: "The file has a header but no rows." };
  if (dataRows.length > MAX_IMPORT_ROWS) {
    return { ...result, fatal: `Import at most ${MAX_IMPORT_ROWS} rows at a time.` };
  }

  const seen = new Set(existing.map(duplicateKey));
  const cell = (r, name) => (col[name] === -1 ? "" : unescapeCell((r[col[name]] ?? "").trim()));

  dataRows.forEach((r, index) => {
    const row = index + 2; // 1-based, after the header
    const form = {
      name: cell(r, "name"),
      type: cell(r, "type"),
      price: cleanPrice(cell(r, "price")),
      renewalDate: cell(r, "renewalDate"),
    };
    const billingCycle = matchOption(BILLING_CYCLES, cell(r, "billingCycle"), "MONTHLY");
    const status = matchOption(STATUSES, cell(r, "status"), "ACTIVE");

    const fieldErrors = validateSubscription(form);
    // Type is optional here, unlike in the form: uncategorized subscriptions export without one.
    delete fieldErrors.type;
    if (fieldErrors.renewalDate) fieldErrors.renewalDate = "Date must be YYYY-MM-DD";
    const problems = Object.values(fieldErrors);
    if (!billingCycle) problems.push("billingCycle must be MONTHLY or YEARLY");
    if (!status) problems.push("status must be ACTIVE, PAUSED or CANCELLED");
    if (problems.length > 0) {
      result.errors.push({ row, message: problems.join("; ") });
      return;
    }

    const key = duplicateKey(form);
    if (seen.has(key)) {
      result.duplicates.push(form.name);
      return;
    }
    seen.add(key);

    result.items.push({
      name: form.name,
      type: form.type,
      price: Number(form.price),
      renewalDate: form.renewalDate || null,
      billingCycle,
      status,
    });
  });

  return result;
};
