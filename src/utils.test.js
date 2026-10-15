import {
  billingCycleOf,
  billingPeriodOf,
  daysUntil,
  describeRenewal,
  formatPrice,
  groupSpendByType,
  isUrgent,
  matchesSearch,
  monthlyCost,
  parseLocalDate,
  sortSubscriptions,
  sumMonthlyCosts,
  sumPrices,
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
    { id: 3, name: "Overdue", renewalDate: "2026-10-05" },
    { id: 4, name: "Today", renewalDate: "2026-10-07" },
    { id: 5, name: "No date", renewalDate: null },
  ];

  test("returns overdue and upcoming renewals within the window, soonest first", () => {
    const result = upcomingRenewals(subs, 7, today);
    expect(result.map(({ sub, days }) => [sub.name, days])).toEqual([
      ["Overdue", -2],
      ["Today", 0],
      ["Week", 7],
    ]);
  });

  test("respects a smaller window", () => {
    expect(upcomingRenewals(subs, 3, today).map(({ sub }) => sub.name)).toEqual([
      "Overdue",
      "Today",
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

  test("next renewal: overdue first, no date last, ties by name", () => {
    expect(names("renewal")).toEqual(["Hotstar", "Netflix", "spotify", "Apple Music", "iCloud"]);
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
    });
    expect(toFormValues({ name: "Old", price: 10 }).billingCycle).toBe("MONTHLY");
  });

  test("turn form values into the request body", () => {
    expect(
      toPayload({
        name: "  Netflix ",
        type: " OTT",
        price: "649.50",
        renewalDate: "",
        billingCycle: "MONTHLY",
      }),
    ).toEqual({
      name: "Netflix",
      type: "OTT",
      price: 649.5,
      renewalDate: null,
      billingCycle: "MONTHLY",
    });
  });
});
