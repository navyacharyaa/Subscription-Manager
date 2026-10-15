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

// Monthly spend and count per type, using the first spelling seen as the label, sorted by spend
// (highest first). Yearly plans count as a twelfth of their price.
export const groupSpendByType = (subs) => {
  const groups = new Map();
  for (const s of subs) {
    const key = typeKey(s.type);
    if (!groups.has(key)) groups.set(key, { key, name: typeLabel(s.type), value: 0, count: 0 });
    const group = groups.get(key);
    group.value += monthlyCost(s);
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

// Renewals this close (or already overdue) are highlighted and trigger reminders.
export const URGENT_DAYS = 3;
export const UPCOMING_DAYS = 7;

export const isUrgent = (days) => days !== null && days <= URGENT_DAYS;

// Subscriptions renewing within `withinDays`, overdue ones included, soonest first.
export const upcomingRenewals = (subs, withinDays, today = new Date()) =>
  subs
    .map((sub) => ({ sub, days: daysUntil(sub.renewalDate, today) }))
    .filter(({ days }) => days !== null && days <= withinDays)
    .sort((a, b) => a.days - b.days || compareNames(a.sub, b.sub));

// Case-insensitive match on name or type; an empty query matches everything.
export const matchesSearch = (sub, query) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [sub.name, sub.type].some((field) => (field || "").toLowerCase().includes(q));
};

export const SORT_OPTIONS = [
  { value: "renewal", label: "Next renewal" },
  { value: "price-desc", label: "Monthly cost: high to low" },
  { value: "price-asc", label: "Monthly cost: low to high" },
  { value: "name", label: "Name (A–Z)" },
];

const compareNames = (a, b) =>
  (a.name || "").localeCompare(b.name || "", undefined, { sensitivity: "base" });

// Returns a new array; ties are broken by name so the order is stable and predictable.
export const sortSubscriptions = (subs, sortBy, today = new Date()) => {
  const byRenewal = (a, b) => {
    const da = daysUntil(a.renewalDate, today);
    const db = daysUntil(b.renewalDate, today);
    if (da === db) return 0;
    if (da === null) return 1; // no date: last
    if (db === null) return -1;
    return da - db;
  };
  const comparators = {
    renewal: (a, b) => byRenewal(a, b) || compareNames(a, b),
    "price-desc": (a, b) => monthlyCost(b) - monthlyCost(a) || compareNames(a, b),
    "price-asc": (a, b) => monthlyCost(a) - monthlyCost(b) || compareNames(a, b),
    name: compareNames,
  };
  return [...subs].sort(comparators[sortBy] ?? comparators.renewal);
};

export const BILLING_CYCLES = [
  { value: "MONTHLY", label: "Monthly", period: "month" },
  { value: "YEARLY", label: "Yearly", period: "year" },
];

// Subscriptions saved before billing cycles existed have none; they're monthly.
export const billingCycleOf = (sub) => (sub.billingCycle === "YEARLY" ? "YEARLY" : "MONTHLY");

export const billingPeriodOf = (sub) =>
  BILLING_CYCLES.find((c) => c.value === billingCycleOf(sub)).period;

// What a subscription costs per month, so monthly and yearly plans can be added up and compared.
export const monthlyCost = (sub) =>
  billingCycleOf(sub) === "YEARLY" ? (Number(sub.price) || 0) / 12 : Number(sub.price) || 0;

export const sumMonthlyCosts = (subs) => subs.reduce((sum, s) => sum + monthlyCost(s), 0);

export const EMPTY_FORM = {
  name: "",
  type: "",
  price: "",
  renewalDate: "",
  billingCycle: "MONTHLY",
};

// Form fields are strings; turns a subscription from the API into form values for editing.
export const toFormValues = (sub) => ({
  name: sub.name ?? "",
  type: sub.type ?? "",
  price: sub.price == null ? "" : String(Number(sub.price)),
  renewalDate: sub.renewalDate ?? "",
  billingCycle: billingCycleOf(sub),
});

// Turns validated form values into the request body the API expects.
export const toPayload = (form) => ({
  name: form.name.trim(),
  type: form.type.trim(),
  price: Number(form.price),
  renewalDate: form.renewalDate || null,
  billingCycle: form.billingCycle,
});
