import { useEffect, useRef, useState } from "react";
import { parseCsv, prepareImport, toCsv } from "../csv";

const button =
  "cursor-pointer rounded bg-subtle px-3 py-1 text-sm font-medium text-fg hover:bg-line disabled:cursor-not-allowed disabled:opacity-60";
const MAX_LISTED = 10;

// Excel needs a byte-order mark to read UTF-8 CSV files correctly; the importer strips it.
const BYTE_ORDER_MARK = String.fromCharCode(0xfeff);

const today = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
};

const downloadCsv = (subs) => {
  const blob = new Blob([BYTE_ORDER_MARK + toCsv(subs)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `subscriptions-${today()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

// Server errors for the import are keyed by item position, e.g. "[2].price".
const describeServerErrors = (fieldErrors, items) =>
  Object.entries(fieldErrors).map(([key, message]) => {
    const match = key.match(/^\[(\d+)\]/);
    const item = match ? items[Number(match[1])] : null;
    return item ? `${item.name}: ${message}` : message;
  });

// `onImport(items)` resolves to { ok, fieldErrors } and saves all or nothing.
export default function DataTools({ subs, onImport }) {
  const fileInputRef = useRef(null);
  const importButtonRef = useRef(null);
  const previewHeadingRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [importing, setImporting] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (preview) previewHeadingRef.current?.focus();
  }, [preview]);

  const chooseFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // so choosing the same file again still triggers a change
    if (!file) return;
    setMessage("");
    setServerErrors([]);
    let rows;
    try {
      rows = parseCsv(await file.text());
    } catch {
      setPreview({ fileName: file.name, fatal: "The file couldn't be read." });
      return;
    }
    setPreview({ fileName: file.name, ...prepareImport(rows, subs) });
  };

  const close = () => {
    setPreview(null);
    setServerErrors([]);
    importButtonRef.current?.focus();
  };

  const confirmImport = async () => {
    setImporting(true);
    const result = await onImport(preview.items);
    setImporting(false);
    if (result.ok) {
      const n = preview.items.length;
      setMessage(`Imported ${n} subscription${n === 1 ? "" : "s"}.`);
      close();
    } else if (result.fieldErrors) {
      setServerErrors(describeServerErrors(result.fieldErrors, preview.items));
    }
  };

  const count = preview?.items?.length ?? 0;

  return (
    <div className="mx-auto mt-4 max-w-md">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => downloadCsv(subs)}
          disabled={subs.length === 0}
          className={button}
        >
          Export CSV
        </button>
        <button
          type="button"
          ref={importButtonRef}
          onClick={() => fileInputRef.current?.click()}
          className={button}
        >
          Import CSV
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={chooseFile}
          className="hidden"
          data-testid="csv-file-input"
        />
      </div>

      <p role="status" className="mt-2 text-center text-sm text-success-soft-fg">
        {message}
      </p>

      {preview && (
        <section
          aria-labelledby="import-preview-heading"
          className="mt-2 rounded-xl border border-line bg-surface p-4 text-sm shadow-card"
        >
          <h3
            id="import-preview-heading"
            ref={previewHeadingRef}
            tabIndex={-1}
            className="text-base font-semibold"
          >
            Import from {preview.fileName}
          </h3>

          {preview.fatal ? (
            <p className="mt-2 text-danger-soft-fg">{preview.fatal}</p>
          ) : (
            <>
              <p className="mt-2">
                {count === 0
                  ? "Nothing to import."
                  : `Ready to import ${count} subscription${count === 1 ? "" : "s"}.`}
              </p>

              {preview.duplicates.length > 0 && (
                <p className="mt-2 text-fg-muted">
                  Skipping {preview.duplicates.length} already in your list:{" "}
                  {preview.duplicates.slice(0, MAX_LISTED).join(", ")}
                  {preview.duplicates.length > MAX_LISTED && ", …"}
                </p>
              )}

              {preview.errors.length > 0 && (
                <div className="mt-2">
                  <p className="text-warning-soft-fg">
                    {preview.errors.length} row{preview.errors.length === 1 ? "" : "s"} can't be
                    imported and will be skipped:
                  </p>
                  <ul className="mt-1 list-disc pl-5 text-fg-muted">
                    {preview.errors.slice(0, MAX_LISTED).map((e) => (
                      <li key={e.row}>
                        Row {e.row}: {e.message}
                      </li>
                    ))}
                    {preview.errors.length > MAX_LISTED && (
                      <li>and {preview.errors.length - MAX_LISTED} more</li>
                    )}
                  </ul>
                </div>
              )}

              {serverErrors.length > 0 && (
                <div role="alert" className="mt-2 text-danger-soft-fg">
                  <p>The server rejected the import, so nothing was saved:</p>
                  <ul className="mt-1 list-disc pl-5">
                    {serverErrors.map((text) => (
                      <li key={text}>{text}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          <div className="mt-3 flex gap-2">
            {!preview.fatal && count > 0 && (
              <button
                type="button"
                onClick={confirmImport}
                disabled={importing}
                className={`${button} bg-primary text-on-primary! hover:bg-primary-hover disabled:cursor-wait`}
              >
                {importing ? "Importing…" : `Import ${count}`}
              </button>
            )}
            <button type="button" onClick={close} disabled={importing} className={button}>
              {preview.fatal || count === 0 ? "Close" : "Cancel"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
