import {
  billingCycleOf,
  billingPeriodOf,
  daysUntil,
  daysUntilRenewal,
  describeRenewal,
  formatPrice,
  formatPriceShort,
  groupSpendByType,
  isActive,
  isUrgent,
  matchesSearch,
  monthlyCost,
  nextRenewalDate,
  parseLocalDate,
  projectMonthlyCharges,
  sortSubscriptions,
  statusOf,
  sumMonthlyCosts,
  sumPrices,
  keepBillingDay,
  toFormValues,
  toPayload,
  upcomingRenewals,
  validateSubscription,
} from "./utils";

describe("parseLocalDate", () => {
  test("parses YYYY-MM-DD as a local date", () => {
    const date = parseLocalDate("2026-10-07");
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 9, 7]);
  });

  test.each([null, undefined, "", "garbage", "2026-02-30"])("returns null for %p", (value) => {
    expect(parseLocalDate(value)).toBeNull();
  });
});

describe("daysUntil", () => {
  // Late evening, to catch the old UTC-midnight off-by-one.
  const today = new Date(2026, 9, 7, 23, 30);

  test.each([
    ["2026-10-07", 0],
    ["2026-10-08", 1],
    ["2026-10-17", 10],
    ["2026-10-01", -6],
    ["2027-10-07", 365],
  ])("%s → %i", (date, expected) => {
    expect(daysUntil(date, today)).toBe(expected);
  });

  test("returns null when there is no date", () => {
    expect(daysUntil("", today)).toBeNull();
    expect(daysUntil(null, today)).toBeNull();
  });
});

describe("describeRenewal", () => {
  test.each([
    [null, "No renewal date"],
    [-1, "Overdue by 1 day"],
    [-5, "Overdue by 5 days"],
    [0, "Renews today"],
    [1, "Renews tomorrow"],
    [12, "Renews in 12 days"],
  ])("%p → %s", (days, text) => {
    expect(describeRenewal(days)).toBe(text);
  });
});

describe("formatPrice / sumPrices", () => {
  test("formats rupees with two decimals and avoids float noise", () => {
    expect(formatPrice(0.1 + 0.2)).toBe("₹0.30");
    expect(formatPrice(149900)).toBe("₹1,49,900.00");
  });

  test("treats missing or invalid prices as 0", () => {
    expect(formatPrice(undefined)).toBe("₹0.00");
    expect(sumPrices([{ price: 199 }, { price: "100.5" }, { price: null }, {}])).toBeCloseTo(299.5);
  });
});

describe("validateSubscription", () => {
  const valid = { name: "Netflix", type: "OTT", price: "199", renewalDate: "" };

  test("accepts a valid form with an optional date", () => {
    expect(validateSubscription(valid)).toEqual({});
  });

  test("requires name, type and price", () => {
    const errors = validateSubscription({ name: "  ", type: "", price: "", renewalDate: "" });
    expect(Object.keys(errors).sort()).toEqual(["name", "price", "type"]);
  });

  test("rejects negative or non-numeric prices", () => {
    expect(validateSubscription({ ...valid, price: "-1" }).price).toMatch(/negative/);
    expect(validateSubscription({ ...valid, price: "abc" }).price).toBeDefined();
  });
});

describe("groupSpendByType", () => {
  test("groups types case- and whitespace-insensitively, sorted by spend", () => {
    const groups = groupSpendByType([
      { type: "Music", price: 119 },
      { type: "OTT", price: 199 },
      { type: " ott ", price: "149" },
      { type: "", price: 50 },
      { type: null, price: 10 },
    ]);
    expect(groups).toEqual([
      { key: "ott", name: "OTT", value: 348, count: 2 },
      { key: "music", name: "Music", value: 119, count: 1 },
      { key: "", name: "Uncategorized", value: 60, count: 2 },
    ]);
  });

  test("returns an empty list for no subscriptions", () => {
    expect(groupSpendByType([])).toEqual([]);
  });
});

describe("isUrgent", () => {
  test.each([
    [null, false],
    [-2, true],
    [0, true],
    [3, true],
    [4, false],
  ])("%p → %p", (days, expected) => {
    expect(isUrgent(days)).toBe(expected);
  });
});

describe("upcomingRenewals", () => {
  const today = new Date(2026, 9, 7, 9, 0);
  const subs = [
    { id: 1, name: "Later", renewalDate: "2026-10-20" },
    { id: 2, name: "Week", renewalDate: "2026-10-14" },
    { id: 3, name: "Passed", renewalDate: "2026-10-05" }, // monthly → Nov 5, outside the window
    { id: 6, name: "Rolled", renewalDate: "2026-09-10" }, // monthly → Oct 10, inside it
    { id: 4, name: "Today", renewalDate: "2026-10-07" },
    { id: 5, name: "No date", renewalDate: null },
  ];

  test("returns next renewals within the window, soonest first, with passed dates moved forward", () => {
    const result = upcomingRenewals(subs, 7, today);
    expect(result.map(({ sub, days }) => [sub.name, days])).toEqual([
      ["Today", 0],
      ["Rolled", 3],
      ["Week", 7],
    ]);
  });

  test("respects a smaller window", () => {
    expect(upcomingRenewals(subs, 3, today).map(({ sub }) => sub.name)).toEqual([
      "Today",
      "Rolled",
    ]);
  });
});

describe("matchesSearch", () => {
  const sub = { name: "Netflix Premium", type: "OTT" };

  test.each([
    ["", true],
    ["   ", true],
    ["netflix", true],
    ["  PREMIUM ", true],
    ["ott", true],
    ["spotify", false],
  ])("%p → %p", (query, expected) => {
    expect(matchesSearch(sub, query)).toBe(expected);
  });

  test("handles missing fields", () => {
    expect(matchesSearch({ name: "iCloud", type: null }, "cloud")).toBe(true);
  });
});

describe("sortSubscriptions", () => {
  const today = new Date(2026, 9, 7);
  const subs = [
    { id: 1, name: "spotify", price: 119, renewalDate: "2026-10-19" },
    { id: 2, name: "Netflix", price: 649, renewalDate: "2026-10-09" },
    { id: 3, name: "iCloud", price: 75, renewalDate: null },
    { id: 4, name: "Hotstar", price: 299, renewalDate: "2026-10-04" },
    { id: 5, name: "Apple Music", price: 119, renewalDate: null },
  ];
  const names = (sortBy) => sortSubscriptions(subs, sortBy, today).map((s) => s.name);

  test("next renewal: soonest first (passed dates move forward), no date last, ties by name", () => {
    // Hotstar's Oct 4 has passed, so it next renews Nov 4: after Netflix (Oct 9) and Spotify (Oct 19).
    expect(names("renewal")).toEqual(["Netflix", "spotify", "Hotstar", "Apple Music", "iCloud"]);
  });

  test("price high to low and low to high, ties by name", () => {
    expect(names("price-desc")).toEqual(["Netflix", "Hotstar", "Apple Music", "spotify", "iCloud"]);
    expect(names("price-asc")).toEqual(["iCloud", "Apple Music", "spotify", "Hotstar", "Netflix"]);
  });

  test("name ignores case", () => {
    expect(names("name")).toEqual(["Apple Music", "Hotstar", "iCloud", "Netflix", "spotify"]);
  });

  test("does not mutate the input and falls back to renewal order", () => {
    const copy = [...subs];
    expect(names("bogus")).toEqual(names("renewal"));
    expect(subs).toEqual(copy);
  });
});

describe("billing cycles", () => {
  test("treats a missing or unknown billing cycle as monthly", () => {
    expect(billingCycleOf({})).toBe("MONTHLY");
    expect(billingCycleOf({ billingCycle: "WEEKLY" })).toBe("MONTHLY");
    expect(billingCycleOf({ billingCycle: "YEARLY" })).toBe("YEARLY");
    expect(billingPeriodOf({ billingCycle: "YEARLY" })).toBe("year");
    expect(billingPeriodOf({})).toBe("month");
  });

  test("monthlyCost divides yearly plans by 12", () => {
    expect(monthlyCost({ price: 649 })).toBe(649);
    expect(monthlyCost({ price: 1200, billingCycle: "YEARLY" })).toBe(100);
    expect(monthlyCost({ price: "999", billingCycle: "YEARLY" })).toBeCloseTo(83.25);
    expect(monthlyCost({ price: null })).toBe(0);
  });

  test("sumMonthlyCosts adds monthly equivalents", () => {
    const subs = [{ price: 649 }, { price: 1200, billingCycle: "YEARLY" }];
    expect(sumMonthlyCosts(subs)).toBe(749);
  });

  test("groupSpendByType and price sorting use the monthly equivalent", () => {
    const subs = [
      { id: 1, name: "Prime", type: "OTT", price: 1499, billingCycle: "YEARLY" }, // ≈124.92/mo
      { id: 2, name: "Netflix", type: "OTT", price: 649 },
      { id: 3, name: "Spotify", type: "Music", price: 119 },
      { id: 4, name: "Game Pass", type: "Gaming", price: 1200, billingCycle: "YEARLY" }, // 100/mo
    ];
    const [ott, music, gaming] = groupSpendByType(subs);
    expect(ott.value).toBeCloseTo(773.92);
    expect([music.name, gaming.name]).toEqual(["Music", "Gaming"]);
    expect(sortSubscriptions(subs, "price-desc").map((s) => s.name)).toEqual([
      "Netflix",
      "Prime",
      "Spotify",
      "Game Pass",
    ]);
  });
});

describe("toFormValues / toPayload", () => {
  test("turn an API subscription into string form values", () => {
    expect(
      toFormValues({
        id: 7,
        name: "Netflix",
        type: "OTT",
        price: 649.0,
        renewalDate: null,
        billingCycle: "YEARLY",
      }),
    ).toEqual({
      name: "Netflix",
      type: "OTT",
      price: "649",
      renewalDate: "",
      billingCycle: "YEARLY",
      status: "ACTIVE",
    });
    expect(toFormValues({ name: "Old", price: 10 }).billingCycle).toBe("MONTHLY");
    expect(toFormValues({ name: "Old", price: 10, status: "PAUSED" }).status).toBe("PAUSED");
  });

  test("turn form values into the request body", () => {
    expect(
      toPayload({
        name: "  Netflix ",
        type: " OTT",
        price: "649.50",
        renewalDate: "",
        billingCycle: "MONTHLY",
        status: "CANCELLED",
      }),
    ).toEqual({
      name: "Netflix",
      type: "OTT",
      price: 649.5,
      renewalDate: null,
      billingCycle: "MONTHLY",
      status: "CANCELLED",
    });
  });
});

describe("nextRenewalDate", () => {
  const at = (y, m, d) => new Date(y, m - 1, d, 21, 30); // late evening, to catch day-boundary bugs
  const next = (renewalDate, today, billingCycle) =>
    nextRenewalDate({ renewalDate, billingCycle }, today);

  test("leaves today and future dates alone", () => {
    expect(next("2026-10-15", at(2026, 10, 15))).toBe("2026-10-15");
    expect(next("2026-12-01", at(2026, 10, 15))).toBe("2026-12-01");
  });

  test("returns null without a valid date", () => {
    expect(next(null, at(2026, 10, 15))).toBeNull();
    expect(next("", at(2026, 10, 15))).toBeNull();
    expect(next("2026-02-30", at(2026, 10, 15))).toBeNull();
  });

  test("moves a passed monthly date forward to the next month", () => {
    expect(next("2026-10-14", at(2026, 10, 15))).toBe("2026-11-14");
    expect(next("2026-09-20", at(2026, 10, 15))).toBe("2026-10-20");
    expect(next("2026-09-15", at(2026, 10, 15))).toBe("2026-10-15"); // lands on today
  });

  test("handles dates many periods in the past and across years", () => {
    expect(next("2023-03-05", at(2026, 10, 15))).toBe("2026-11-05");
    expect(next("2025-12-20", at(2026, 1, 10))).toBe("2026-01-20");
  });

  test("clamps to the end of shorter months without drifting", () => {
    // Jan 31 → Feb 28 (2026 is not a leap year), then back to the 31st.
    expect(next("2026-01-31", at(2026, 2, 1))).toBe("2026-02-28");
    expect(next("2026-01-31", at(2026, 3, 1))).toBe("2026-03-31");
    expect(next("2026-01-31", at(2026, 4, 5))).toBe("2026-04-30");
    expect(next("2024-01-31", at(2024, 2, 10))).toBe("2024-02-29"); // leap year
  });

  test("moves yearly plans forward by whole years", () => {
    expect(next("2025-03-10", at(2026, 10, 15), "YEARLY")).toBe("2027-03-10");
    expect(next("2025-11-01", at(2026, 10, 15), "YEARLY")).toBe("2026-11-01");
    expect(next("2020-10-15", at(2026, 10, 15), "YEARLY")).toBe("2026-10-15");
  });

  test("renews Feb 29 yearly plans on Feb 28 in non-leap years, Feb 29 in leap years", () => {
    expect(next("2024-02-29", at(2025, 1, 1), "YEARLY")).toBe("2025-02-28");
    expect(next("2024-02-29", at(2027, 6, 1), "YEARLY")).toBe("2028-02-29");
  });

  test("daysUntilRenewal never goes negative for dated subscriptions", () => {
    const today = at(2026, 10, 15);
    expect(daysUntilRenewal({ renewalDate: "2026-10-12" }, today)).toBe(28); // → Nov 12
    expect(daysUntilRenewal({ renewalDate: "2026-10-15" }, today)).toBe(0);
    expect(daysUntilRenewal({ renewalDate: null }, today)).toBeNull();
  });
});

describe("status", () => {
  const today = new Date(2026, 9, 15);
  const soon = { id: 1, name: "Soon", renewalDate: "2026-10-17" };

  test("defaults to active for missing or unknown values", () => {
    expect(statusOf({})).toBe("ACTIVE");
    expect(statusOf({ status: "DELETED" })).toBe("ACTIVE");
    expect(statusOf({ status: "PAUSED" })).toBe("PAUSED");
    expect(isActive({ status: "CANCELLED" })).toBe(false);
  });

  test("paused and cancelled subscriptions have no upcoming renewal", () => {
    expect(daysUntilRenewal(soon, today)).toBe(2);
    expect(daysUntilRenewal({ ...soon, status: "PAUSED" }, today)).toBeNull();
    expect(daysUntilRenewal({ ...soon, status: "CANCELLED" }, today)).toBeNull();
  });

  test("are left out of upcoming renewals and sort last by renewal", () => {
    const subs = [
      { ...soon, id: 1, name: "Paused soon", status: "PAUSED" },
      { ...soon, id: 2, name: "Active later", renewalDate: "2026-11-30" },
      { ...soon, id: 3, name: "Active soon" },
    ];
    expect(upcomingRenewals(subs, 7, today).map(({ sub }) => sub.name)).toEqual(["Active soon"]);
    expect(sortSubscriptions(subs, "renewal", today).map((s) => s.name)).toEqual([
      "Active soon",
      "Active later",
      "Paused soon",
    ]);
  });
});

describe("keepBillingDay", () => {
  const today = new Date(2026, 1, 10); // 10 Feb 2026
  const sub = { renewalDate: "2026-01-31", billingCycle: "MONTHLY" };
  const saved = (changes) =>
    keepBillingDay(sub, { renewalDate: "2026-02-28", billingCycle: "MONTHLY", ...changes }, today)
      .renewalDate;

  test("keeps the 31st when the upcoming date is saved unchanged in a short month", () => {
    expect(saved({})).toBe("2026-01-31");
  });

  test("uses a date that was changed or cleared", () => {
    expect(saved({ renewalDate: "2026-02-15" })).toBe("2026-02-15");
    expect(saved({ renewalDate: null })).toBeNull();
  });

  test("keeps the date shown when a new billing cycle would move it", () => {
    expect(saved({ billingCycle: "YEARLY" })).toBe("2026-02-28");
  });

  test("leaves undated subscriptions undated", () => {
    expect(keepBillingDay({}, { renewalDate: null }, today).renewalDate).toBeNull();
  });
});

describe("projectMonthlyCharges", () => {
  const today = new Date(2026, 9, 15); // 15 Oct 2026
  const totals = (subs) =>
    projectMonthlyCharges(subs, today).map((b) => [b.key, Math.round(b.total * 100) / 100]);

  test("covers this month and the next 11", () => {
    const keys = projectMonthlyCharges([], today).map((b) => b.key);
    expect(keys).toHaveLength(12);
    expect(keys[0]).toBe("2026-10");
    expect(keys[11]).toBe("2027-09");
  });

  test("charges monthly plans on each renewal, from the next one on", () => {
    // Renewed on the 10th: this month's charge has passed, so October is 0.
    const result = totals([{ price: 100, renewalDate: "2026-09-10" }]);
    expect(result[0]).toEqual(["2026-10", 0]);
    expect(result.slice(1).every(([, t]) => t === 100)).toBe(true);
    // Renews on the 20th: still to come this month.
    expect(totals([{ price: 50, renewalDate: "2026-09-20" }])[0]).toEqual(["2026-10", 50]);
  });

  test("charges yearly plans the full price once, in their renewal month", () => {
    const result = totals([{ price: 1200, renewalDate: "2025-03-05", billingCycle: "YEARLY" }]);
    expect(result.filter(([, t]) => t > 0)).toEqual([["2027-03", 1200]]);
  });

  test("keeps month-end plans on their day without drifting", () => {
    // Billed on the 31st: Oct 31, Nov 30, Dec 31... every month gets exactly one charge.
    const result = totals([{ price: 10, renewalDate: "2026-01-31" }]);
    expect(result.every(([, t]) => t === 10)).toBe(true);
  });

  test("spreads undated yearly plans and marks those months as estimated", () => {
    const result = projectMonthlyCharges(
      [
        { price: 1200, billingCycle: "YEARLY" },
        { price: 30, renewalDate: null },
      ],
      today,
    );
    expect(result.every((b) => b.total === 130 && b.estimated)).toBe(true);
  });

  test("leaves out paused and cancelled subscriptions", () => {
    const result = totals([
      { price: 100, renewalDate: "2026-10-20", status: "PAUSED" },
      { price: 100, renewalDate: "2026-10-20", status: "CANCELLED" },
    ]);
    expect(result.every(([, t]) => t === 0)).toBe(true);
  });
});

describe("formatPriceShort", () => {
  test("rounds to whole rupees with Indian grouping", () => {
    expect(formatPriceShort(149999.6)).toBe("₹1,50,000");
    expect(formatPriceShort(undefined)).toBe("₹0");
  });
});
