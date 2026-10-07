const MS_PER_DAY = 1000 * 60 * 60 * 24;

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export const formatPrice = (amount) => inr.format(Number(amount) || 0);

export const sumPrices = (subs) => subs.reduce((sum, s) => sum + (Number(s.price) || 0), 0);

export const UNCATEGORIZED = "Uncategorized";

// Filter value meaning "no type filter". Not a valid typeKey, so it never clashes with a real type.
export const ALL_TYPES = "__all__";

// Types are free text, so "OTT", "ott" and " Ott " are treated as the same type.
export const typeKey = (type) => (type || "").trim().toLowerCase();

const typeLabel = (type) => (type || "").trim() || UNCATEGORIZED;

// Spend and count per type, using the first spelling seen as the label, sorted by spend (highest first).
export const groupSpendByType = (subs) => {
  const groups = new Map();
  for (const s of subs) {
    const key = typeKey(s.type);
    if (!groups.has(key)) groups.set(key, { key, name: typeLabel(s.type), value: 0, count: 0 });
    const group = groups.get(key);
    group.value += Number(s.price) || 0;
    group.count += 1;
  }
  return [...groups.values()].sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
};

// Parses "YYYY-MM-DD" as a local date. `new Date("YYYY-MM-DD")` would give
// UTC midnight, which shifts the day count depending on the time of day.
export const parseLocalDate = (value) => {
  if (!value) return null;
  const [y, m, d] = String(value).split("-").map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 ? date : null;
};

// Whole days from `today` to the given date: 0 = today, negative = past, null = no/invalid date.
export const daysUntil = (value, today = new Date()) => {
  const date = parseLocalDate(value);
  if (!date) return null;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((date - start) / MS_PER_DAY);
};

export const describeRenewal = (days) => {
  if (days === null) return "No renewal date";
  if (days < 0) return `Overdue by ${-days} day${days === -1 ? "" : "s"}`;
  if (days === 0) return "Renews today";
  if (days === 1) return "Renews tomorrow";
  return `Renews in ${days} days`;
};

export const validateSubscription = (form) => {
  const errors = {};
  if (!form.name.trim()) errors.name = "Name is required";
  if (!form.type.trim()) errors.type = "Type is required";
  const price = Number(form.price);
  if (form.price === "" || !Number.isFinite(price)) errors.price = "Enter a price";
  else if (price < 0) errors.price = "Price can't be negative";
  if (form.renewalDate && !parseLocalDate(form.renewalDate)) {
    errors.renewalDate = "Enter a valid date";
  }
  return errors;
};
