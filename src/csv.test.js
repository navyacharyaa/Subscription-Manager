import { CSV_COLUMNS, parseCsv, prepareImport, toCsv } from "./csv";

describe("toCsv", () => {
  test("writes a header and one row per subscription, with defaults filled in", () => {
    const csv = toCsv([
      {
        id: 1,
        name: "Netflix",
        type: "OTT",
        price: 649,
        billingCycle: "MONTHLY",
        renewalDate: "2026-11-01",
        status: "ACTIVE",
      },
      { id: 2, name: "iCloud", type: "", price: 75, renewalDate: null },
    ]);
    expect(csv).toBe(
      "name,type,price,billingCycle,renewalDate,status\r\n" +
        "Netflix,OTT,649,MONTHLY,2026-11-01,ACTIVE\r\n" +
        "iCloud,,75,MONTHLY,,ACTIVE\r\n",
    );
  });

  test("quotes commas, quotes and newlines", () => {
    const csv = toCsv([{ name: 'Disney+, "Hotstar"', type: "OTT\nTV", price: 299 }]);
    expect(csv.split("\r\n")[1]).toBe('"Disney+, ""Hotstar""","OTT\nTV",299,MONTHLY,,ACTIVE');
  });

  test("neutralises values a spreadsheet would run as formulas", () => {
    const csv = toCsv([{ name: '=HYPERLINK("http://x")', type: "+cmd", price: 1 }]);
    expect(csv.split("\r\n")[1]).toBe(`"'=HYPERLINK(""http://x"")",'+cmd,1,MONTHLY,,ACTIVE`);
  });
});

describe("parseCsv", () => {
  test("parses quoted fields with commas, doubled quotes and newlines", () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi""\nthere"\r\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"\nthere'],
    ]);
  });

  test("handles LF endings, a byte-order mark, no trailing newline and blank lines", () => {
    expect(parseCsv("\uFEFFname,price\n\nNetflix,649\n  \nSpotify,119")).toEqual([
      ["name", "price"],
      ["Netflix", "649"],
      ["Spotify", "119"],
    ]);
  });

  test("keeps empty fields", () => {
    expect(parseCsv("a,,c\n,,\n")).toEqual([["a", "", "c"]]);
    expect(parseCsv("a,,c\n1,,3")).toEqual([
      ["a", "", "c"],
      ["1", "", "3"],
    ]);
  });
});

describe("prepareImport", () => {
  const rows = (text) => parseCsv(text);

  test("round-trips an export, including tricky values", () => {
    const subs = [
      {
        name: "Netflix",
        type: "OTT",
        price: 649,
        billingCycle: "MONTHLY",
        renewalDate: "2026-11-01",
        status: "ACTIVE",
      },
      {
        name: '=SUM(1,2) "x"',
        type: "",
        price: 1499.5,
        billingCycle: "YEARLY",
        renewalDate: null,
        status: "CANCELLED",
      },
    ];
    const result = prepareImport(parseCsv(toCsv(subs)));
    expect(result.errors).toEqual([]);
    expect(result.items).toEqual(subs);
  });

  test("matches columns by header in any order and case, ignoring unknown ones", () => {
    const result = prepareImport(rows("Price,NOTES,Name\n649,whatever,Netflix"));
    expect(result.items).toEqual([
      {
        name: "Netflix",
        type: "",
        price: 649,
        renewalDate: null,
        billingCycle: "MONTHLY",
        status: "ACTIVE",
      },
    ]);
  });

  test("accepts rupee symbols, thousands separators and lowercase options", () => {
    const result = prepareImport(
      rows('name,price,billingCycle,status\nPrime,"₹1,499.00",yearly,paused'),
    );
    expect(result.items[0]).toMatchObject({
      price: 1499,
      billingCycle: "YEARLY",
      status: "PAUSED",
    });
  });

  test("reports invalid rows with their line numbers and keeps the valid ones", () => {
    const result = prepareImport(
      rows(
        [
          "name,price,renewalDate,billingCycle,status",
          "Good,100,,,",
          ",50,,,",
          "Bad price,abc,,,",
          "Bad date,10,01/11/2026,,",
          "Bad options,10,,WEEKLY,DELETED",
        ].join("\n"),
      ),
    );
    expect(result.items.map((i) => i.name)).toEqual(["Good"]);
    expect(result.errors).toEqual([
      { row: 3, message: "Name is required" },
      { row: 4, message: "Enter a price" },
      { row: 5, message: "Date must be YYYY-MM-DD" },
      {
        row: 6,
        message:
          "billingCycle must be MONTHLY or YEARLY; status must be ACTIVE, PAUSED or CANCELLED",
      },
    ]);
  });

  test("skips rows that duplicate existing subscriptions or earlier rows", () => {
    const existing = [{ name: "Netflix", type: "OTT" }];
    const result = prepareImport(
      rows(
        "name,type,price\nnetflix,ott,649\nSpotify,Music,119\nSPOTIFY,music,119\nNetflix,Other,1",
      ),
      existing,
    );
    expect(result.items.map((i) => `${i.name}/${i.type}`)).toEqual([
      "Spotify/Music",
      "Netflix/Other",
    ]);
    expect(result.duplicates).toEqual(["netflix", "SPOTIFY"]);
  });

  test("explains files it can't import at all", () => {
    expect(prepareImport([]).fatal).toBe("The file is empty.");
    expect(prepareImport(rows("name,type\nNetflix,OTT")).fatal).toMatch(/^Missing column: price\./);
    expect(prepareImport(rows("foo,bar\n1,2")).fatal).toMatch(/^Missing columns: name, price\./);
    expect(prepareImport(rows("name,price")).fatal).toBe("The file has a header but no rows.");

    const tooMany = ["name,price", ...Array.from({ length: 501 }, (_, i) => `S${i},1`)].join("\n");
    expect(prepareImport(rows(tooMany)).fatal).toBe("Import at most 500 rows at a time.");
  });

  test("exports every column the importer reads", () => {
    expect(CSV_COLUMNS).toEqual(["name", "type", "price", "billingCycle", "renewalDate", "status"]);
  });
});
