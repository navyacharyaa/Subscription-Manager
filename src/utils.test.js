import {
  daysUntil,
  describeRenewal,
  formatPrice,
  groupSpendByType,
  parseLocalDate,
  sumPrices,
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
