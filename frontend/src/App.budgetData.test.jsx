import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { getSubscriptions, importSubscriptions } from "./api";
import { toCsv } from "./csv";

vi.mock("./api");

const NETFLIX = {
  id: 1,
  name: "Netflix",
  type: "OTT",
  price: 649,
  renewalDate: "2099-01-01",
  billingCycle: "MONTHLY",
  status: "ACTIVE",
};
const SPOTIFY = { ...NETFLIX, id: 2, name: "Spotify", type: "Music", price: 119, status: "PAUSED" };

const renderApp = async (subs = [NETFLIX, SPOTIFY]) => {
  getSubscriptions.mockResolvedValue(subs);
  const view = render(<App />);
  if (subs.length > 0) await screen.findByRole("heading", { name: subs[0].name });
  else await screen.findByText(/no subscriptions yet/i);
  return view;
};

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("budget", () => {
  const setBudget = (amount) => {
    userEvent.click(screen.getByRole("button", { name: /set a monthly budget|change budget/i }));
    const input = screen.getByLabelText("Monthly budget (₹)");
    userEvent.clear(input);
    userEvent.type(input, amount);
    userEvent.click(screen.getByRole("button", { name: "Save budget" }));
  };

  test("sets a budget, shows what's left, and remembers it", async () => {
    const { unmount } = await renderApp();
    setBudget("1000");

    // Only active subscriptions count: Spotify is paused.
    expect(screen.getByText("₹351.00 left of ₹1,000.00 / month")).toBeInTheDocument();
    expect(localStorage.getItem("monthly-budget:me")).toBe("1000");

    unmount();
    await renderApp();
    expect(screen.getByText("₹351.00 left of ₹1,000.00 / month")).toBeInTheDocument();
  });

  test("warns when close to the budget and when over it", async () => {
    await renderApp();
    setBudget("700");
    expect(screen.getByText("₹51.00 left of ₹700.00 / month (93% used)")).toBeInTheDocument();

    setBudget("500");
    expect(screen.getByText("Over budget by ₹149.00")).toBeInTheDocument();
  });

  test("rejects an empty or non-positive amount", async () => {
    await renderApp();
    userEvent.click(screen.getByRole("button", { name: "Set a monthly budget" }));
    userEvent.type(screen.getByLabelText("Monthly budget (₹)"), "0");
    userEvent.click(screen.getByRole("button", { name: "Save budget" }));

    expect(screen.getByText("Enter an amount above zero")).toBeInTheDocument();
    expect(screen.getByLabelText("Monthly budget (₹)")).toHaveAttribute("aria-invalid", "true");
    expect(localStorage.getItem("monthly-budget:me")).toBeNull();
  });

  test("Escape cancels editing, and the budget can be removed", async () => {
    await renderApp();
    setBudget("1000");

    userEvent.click(screen.getByRole("button", { name: "Change budget" }));
    userEvent.keyboard("{Escape}");
    expect(screen.queryByLabelText("Monthly budget (₹)")).not.toBeInTheDocument();

    userEvent.click(screen.getByRole("button", { name: "Remove budget" }));
    expect(screen.getByRole("button", { name: "Set a monthly budget" })).toBeInTheDocument();
    expect(localStorage.getItem("monthly-budget:me")).toBeNull();
  });

  test("still works when browser storage is unavailable", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    await renderApp();
    setBudget("1000");
    expect(screen.getByText("₹351.00 left of ₹1,000.00 / month")).toBeInTheDocument();
  });
});

describe("CSV export", () => {
  test("downloads every subscription as a dated CSV with a byte-order mark", async () => {
    let blob;
    URL.createObjectURL = vi.fn((b) => {
      blob = b;
      return "blob:test";
    });
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () {
      expect(this.download).toMatch(/^subscriptions-\d{4}-\d{2}-\d{2}\.csv$/);
      expect(this.href).toBe("blob:test");
    });

    await renderApp();
    userEvent.click(screen.getByRole("button", { name: "Export CSV" }));

    expect(click).toHaveBeenCalledTimes(1);
    expect(blob.type).toBe("text/csv;charset=utf-8");
    // Blob.text() drops a leading byte-order mark when decoding, so check the raw bytes.
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(bytes.slice(3))).toBe(toCsv([NETFLIX, SPOTIFY]));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:test");
  });

  test("is disabled when there's nothing to export", async () => {
    await renderApp([]);
    expect(screen.getByRole("button", { name: "Export CSV" })).toBeDisabled();
  });
});

describe("CSV import", () => {
  const upload = (text, name = "subs.csv") =>
    userEvent.upload(
      screen.getByTestId("csv-file-input"),
      new File([text], name, { type: "text/csv" }),
    );

  const CSV = [
    "name,type,price,billingCycle,renewalDate,status",
    "Prime,OTT,1499,YEARLY,2027-01-01,ACTIVE",
    "netflix,ott,649,MONTHLY,,ACTIVE", // duplicate of the existing Netflix
    "Hotstar,OTT,299,,,",
    ",Music,10,,,", // no name
  ].join("\n");

  test("previews the file, then imports the valid rows and refreshes", async () => {
    await renderApp([NETFLIX]);
    upload(CSV);

    const preview = await screen.findByRole("dialog", { name: "Import from subs.csv" });
    expect(within(preview).getByText("Ready to import 2 subscriptions.")).toBeInTheDocument();
    expect(
      within(preview).getByText(/Skipping 1 already in your list: netflix/),
    ).toBeInTheDocument();
    expect(within(preview).getByText("Row 5: Name is required")).toBeInTheDocument();
    // Focus starts on the main action.
    expect(within(preview).getByRole("button", { name: "Import 2" })).toHaveFocus();

    importSubscriptions.mockResolvedValue([]);
    getSubscriptions.mockResolvedValue([NETFLIX, { ...NETFLIX, id: 5, name: "Prime" }]);
    userEvent.click(within(preview).getByRole("button", { name: "Import 2" }));

    expect(await screen.findByRole("status", { name: "Notifications" })).toHaveTextContent(
      "Imported 2 subscriptions",
    );
    expect(importSubscriptions).toHaveBeenCalledWith([
      {
        name: "Prime",
        type: "OTT",
        price: 1499,
        renewalDate: "2027-01-01",
        billingCycle: "YEARLY",
        status: "ACTIVE",
      },
      {
        name: "Hotstar",
        type: "OTT",
        price: 299,
        renewalDate: null,
        billingCycle: "MONTHLY",
        status: "ACTIVE",
      },
    ]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Import CSV" })).toHaveFocus();
    expect(await screen.findByRole("heading", { name: "Prime" })).toBeInTheDocument();
  });

  test("cancel closes the preview without importing", async () => {
    await renderApp([NETFLIX]);
    upload(CSV);
    const preview = await screen.findByRole("dialog", { name: "Import from subs.csv" });

    userEvent.click(within(preview).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(importSubscriptions).not.toHaveBeenCalled();
  });

  test("explains a file it can't import", async () => {
    await renderApp([NETFLIX]);
    upload("title,cost\nNetflix,649", "bank.csv");

    const preview = await screen.findByRole("dialog", { name: "Import from bank.csv" });
    expect(within(preview).getByText(/^Missing columns: name, price\./)).toBeInTheDocument();
    expect(within(preview).queryByRole("button", { name: /^Import \d/ })).not.toBeInTheDocument();
    userEvent.click(within(preview).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("shows the server's reasons when it rejects the import", async () => {
    await renderApp([NETFLIX]);
    upload("name,price\nPrime,1499\nHotstar,299");
    const preview = await screen.findByRole("dialog", { name: "Import from subs.csv" });

    importSubscriptions.mockRejectedValue(
      Object.assign(new Error("400"), {
        response: { status: 400, data: { errors: { "[1].price": "Price is too high" } } },
      }),
    );
    userEvent.click(within(preview).getByRole("button", { name: "Import 2" }));

    expect(await within(preview).findByText("Hotstar: Price is too high")).toBeInTheDocument();
    expect(within(preview).getByText(/nothing was saved/i)).toBeInTheDocument();
    expect(within(preview).getByRole("button", { name: "Import 2" })).toBeEnabled();
  });

  test("explains in the dialog when the import fails for another reason", async () => {
    await renderApp([NETFLIX]);
    upload("name,price\nPrime,1499");
    const preview = await screen.findByRole("dialog", { name: "Import from subs.csv" });

    importSubscriptions.mockRejectedValue(new Error("Network Error"));
    userEvent.click(within(preview).getByRole("button", { name: "Import 1" }));

    // Inside the dialog, since the page's banner is behind it; the dialog stays open.
    expect(
      await within(preview).findByText(/couldn't import the subscriptions/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Import from subs.csv" })).toBeInTheDocument();
  });
});
