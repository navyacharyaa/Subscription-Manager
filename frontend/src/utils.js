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

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const toIsoDate = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");

// Adds whole months, clamping to the end of shorter months (Jan 31 + 1 month = Feb 28/29).
const addMonths = (date, months) => {
  const year = date.getFullYear();
  const month = date.getMonth() + months; // Date normalises month overflow into later years
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(date.getDate(), lastDay));
};

// The next renewal on or after `today`, as "YYYY-MM-DD" (null without a date). Subscriptions
// renew automatically, so a stored date in the past is moved forward by whole billing periods.
// Each step is counted from the stored date rather than the previous step, so a plan billed on
// the 31st renews on Feb 28 and then Mar 31 again instead of drifting to the 28th.
export const nextRenewalDate = (sub, today = new Date()) => {
  const anchor = parseLocalDate(sub.renewalDate);
  if (!anchor) return null;
  const start = startOfDay(today);
  if (anchor >= start) return toIsoDate(anchor);

  const step = billingCycleOf(sub) === "YEARLY" ? 12 : 1;
  const monthsBehind =
    (start.getFullYear() - anchor.getFullYear()) * 12 + (start.getMonth() - anchor.getMonth());
  // Start near the answer, then settle on the smallest number of periods that reaches today.
  let periods = Math.max(1, Math.floor(monthsBehind / step));
  while (periods > 1 && addMonths(anchor, (periods - 1) * step) >= start) periods--;
  while (addMonths(anchor, periods * step) < start) periods++;
  return toIsoDate(addMonths(anchor, periods * step));
};

// Days until the next renewal (see nextRenewalDate). Null when there's no date, or when the
// subscription is paused or cancelled: those don't renew, so they're left out of the upcoming
// renewals panel and reminders, and sort last by renewal.
export const daysUntilRenewal = (sub, today = new Date()) =>
  isActive(sub) ? daysUntil(nextRenewalDate(sub, today), today) : null;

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

// Subscriptions whose next renewal is within `withinDays`, soonest first.
export const upcomingRenewals = (subs, withinDays, today = new Date()) =>
  subs
    .map((sub) => ({ sub, days: daysUntilRenewal(sub, today) }))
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
    const da = daysUntilRenewal(a, today);
    const db = daysUntilRenewal(b, today);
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

export const STATUSES = [
  { value: "ACTIVE", label: "Active" },
  { value: "PAUSED", label: "Paused" },
  { value: "CANCELLED", label: "Cancelled" },
];

// Filter value meaning "any status". Not a status the API uses.
export const ALL_STATUSES = "ALL";

// Subscriptions saved before statuses existed have none; they're active.
export const statusOf = (sub) =>
  sub.status === "PAUSED" || sub.status === "CANCELLED" ? sub.status : "ACTIVE";

export const isActive = (sub) => statusOf(sub) === "ACTIVE";

export const EMPTY_FORM = {
  name: "",
  type: "",
  price: "",
  renewalDate: "",
  billingCycle: "MONTHLY",
  status: "ACTIVE",
};

// Form fields are strings; turns a subscription from the API into form values for editing.
export const toFormValues = (sub) => ({
  name: sub.name ?? "",
  type: sub.type ?? "",
  price: sub.price == null ? "" : String(Number(sub.price)),
  renewalDate: nextRenewalDate(sub) ?? "", // the upcoming date, not a passed one
  billingCycle: billingCycleOf(sub),
  status: statusOf(sub),
});

// Turns validated form values into the request body the API expects.
export const toPayload = (form) => ({
  name: form.name.trim(),
  type: form.type.trim(),
  price: Number(form.price),
  renewalDate: form.renewalDate || null,
  billingCycle: form.billingCycle,
  status: form.status,
});

// Forms show the upcoming renewal, not the stored date. Saving that as is would lose the billing
// day: a plan billed on the 31st, saved in February, would renew on the 28th from then on. So when
// the stored date still leads to the renewal in `payload`, keep the stored date.
export const keepBillingDay = (sub, payload, today = new Date()) => {
  const stored = sub.renewalDate ?? null;
  return nextRenewalDate({ ...payload, renewalDate: stored }, today) === payload.renewalDate
    ? { ...payload, renewalDate: stored }
    : payload;
};

// Whole rupees for compact places such as chart axes: ₹1,499.
const inrWhole = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
export const formatPriceShort = (amount) => inrWhole.format(Number(amount) || 0);

const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

// Display only: projected charges for the current month and the 11 after it, from active
// subscriptions. A subscription with a renewal date is charged on each renewal (monthly plans
// every month, yearly plans once). Without a date the charge month is unknown, so a monthly plan
// counts every month and a yearly plan is spread at a twelfth per month (`estimated` marks
// months that include such a spread). Returns [{ key: "2026-10", date, total, estimated }].
export const projectMonthlyCharges = (subs, today = new Date(), months = 12) => {
  const start = new Date(today.getFullYear(), today.getMonth(), 1);
  const buckets = Array.from({ length: months }, (_, i) => {
    const date = addMonths(start, i);
    return { key: monthKey(date), date, total: 0, estimated: false };
  });
  const byKey = new Map(buckets.map((b) => [b.key, b]));
  const windowEnd = addMonths(start, months); // exclusive

  for (const sub of subs.filter(isActive)) {
    const price = Number(sub.price) || 0;
    const yearly = billingCycleOf(sub) === "YEARLY";
    const next = parseLocalDate(nextRenewalDate(sub, today));

    if (!next) {
      for (const b of buckets) {
        b.total += yearly ? price / 12 : price;
        if (yearly) b.estimated = true;
      }
      continue;
    }

    // Each following charge is the next renewal after the previous one. Asking nextRenewalDate
    // (which counts from the stored date) avoids month-end drift: the 31st stays the 31st.
    for (let charge = next; charge < windowEnd;) {
      const bucket = byKey.get(monthKey(charge));
      if (bucket) bucket.total += price;
      const dayAfter = new Date(charge.getFullYear(), charge.getMonth(), charge.getDate() + 1);
      charge = parseLocalDate(nextRenewalDate(sub, dayAfter));
    }
  }
  return buckets;
};
