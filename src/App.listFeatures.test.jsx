import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { getSubscriptions } from "./api";

vi.mock("./api");

const inDays = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
};

const SUBS = [
  { id: 1, name: "Spotify", type: "Music", price: 119, renewalDate: inDays(12) },
  { id: 2, name: "Netflix", type: "OTT", price: 649, renewalDate: inDays(2) },
  { id: 3, name: "iCloud", type: "", price: 75, renewalDate: null },
  { id: 4, name: "Hotstar", type: "ott", price: 299, renewalDate: inDays(-3) },
  { id: 5, name: "Game Pass", type: "Gaming", price: 499, renewalDate: inDays(6) },
];

// Card titles in display order (each card is an <article> named by its heading).
const cardNames = () =>
  screen.queryAllByRole("article").map((a) => within(a).getByRole("heading").textContent);

const renderApp = async (subs = SUBS) => {
  getSubscriptions.mockResolvedValue(subs);
  render(<App />);
  await screen.findByRole("heading", { name: "Netflix" });
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  console.error.mockRestore();
});

describe("upcoming renewals panel", () => {
  test("lists next-7-day renewals, soonest first, with the amount due", async () => {
    await renderApp();
    const panel = screen.getByRole("region", { name: "Upcoming renewals" });

    const rows = within(panel).getAllByRole("listitem");
    const expected = [
      ["Netflix", "Renews in 2 days", "₹649.00"],
      ["Game Pass", "Renews in 6 days", "₹499.00"],
    ];
    expect(rows).toHaveLength(expected.length);
    expected.forEach((texts, i) => {
      for (const text of texts) expect(rows[i]).toHaveTextContent(text);
    });
    expect(within(panel).getByText("₹1,148.00 due")).toBeInTheDocument();
  });

  test("moves passed renewal dates forward instead of showing them as overdue", async () => {
    await renderApp();
    // Hotstar's stored date was 3 days ago; as a monthly plan it next renews about a month later.
    const hotstar = screen.getByRole("article", { name: "Hotstar" });
    expect(within(hotstar).getByText(/^Renews in \d+ days$/)).toBeInTheDocument();
    expect(screen.queryByText(/overdue/i)).not.toBeInTheDocument();
  });

  test("says when nothing is coming up", async () => {
    await renderApp([SUBS[1], SUBS[0]].map((s) => ({ ...s, renewalDate: inDays(30) })));
    const panel = screen.getByRole("region", { name: "Upcoming renewals" });
    expect(within(panel).getByText("Nothing renews in the next 7 days.")).toBeInTheDocument();
  });

  test("hides the reminder button when the browser can't show notifications", async () => {
    await renderApp();
    expect(screen.queryByRole("button", { name: "Remind me" })).not.toBeInTheDocument();
  });

  test("offers reminders and confirms once they're enabled", async () => {
    class FakeNotification {
      static permission = "default";
      static requestPermission = vi.fn(async () => "granted");
    }
    vi.stubGlobal("Notification", FakeNotification);
    try {
      await renderApp();
      userEvent.click(screen.getByRole("button", { name: "Remind me" }));
      expect(await screen.findByText(/reminders are on/i)).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("search and sort", () => {
  test("sorts by next renewal by default, with undated subscriptions last", async () => {
    await renderApp();
    // Hotstar's passed date moves to next month, so it sorts after Spotify (12 days).
    expect(cardNames()).toEqual(["Netflix", "Game Pass", "Spotify", "Hotstar", "iCloud"]);
  });

  test("sorts by price and by name", async () => {
    await renderApp();
    const sort = screen.getByLabelText("Sort by");

    userEvent.selectOptions(sort, "price-desc");
    expect(cardNames()).toEqual(["Netflix", "Game Pass", "Hotstar", "Spotify", "iCloud"]);

    userEvent.selectOptions(sort, "price-asc");
    expect(cardNames()).toEqual(["iCloud", "Spotify", "Hotstar", "Game Pass", "Netflix"]);

    userEvent.selectOptions(sort, "name");
    expect(cardNames()).toEqual(["Game Pass", "Hotstar", "iCloud", "Netflix", "Spotify"]);
  });

  test("searches name and type, case-insensitively, and reports the count", async () => {
    await renderApp();
    const search = screen.getByLabelText("Search");

    userEvent.type(search, "NET");
    expect(cardNames()).toEqual(["Netflix"]);
    expect(screen.getByText("Showing 1 of 5 subscriptions")).toBeInTheDocument();

    userEvent.clear(search);
    userEvent.type(search, "ott");
    expect(cardNames()).toEqual(["Netflix", "Hotstar"]);
  });

  test("combines search with the type filter", async () => {
    await renderApp();
    userEvent.selectOptions(screen.getByLabelText(/filter by type/i), "ott");
    userEvent.type(screen.getByLabelText("Search"), "hot");
    expect(cardNames()).toEqual(["Hotstar"]);
  });

  test("shows a clear-filters action when nothing matches", async () => {
    await renderApp();
    userEvent.selectOptions(screen.getByLabelText(/filter by type/i), "music");
    userEvent.type(screen.getByLabelText("Search"), "zzz");

    expect(screen.getByText(/no subscriptions match/i)).toBeInTheDocument();
    expect(cardNames()).toEqual([]);

    userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(cardNames()).toHaveLength(5);
    expect(screen.getByLabelText("Search")).toHaveValue("");
    expect(screen.getByLabelText(/filter by type/i)).toHaveDisplayValue("All (5)");
  });
});
