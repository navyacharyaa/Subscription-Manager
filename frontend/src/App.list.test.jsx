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

const NETFLIX = { id: 1, name: "Netflix", type: "OTT", price: 649, renewalDate: inDays(1) };
const SPOTIFY = { id: 2, name: "Spotify", type: "Music", price: 119, renewalDate: inDays(9) };
const PRIME = {
  id: 3,
  name: "Prime",
  type: "OTT",
  price: 1499,
  billingCycle: "YEARLY",
  renewalDate: inDays(40),
  status: "PAUSED",
};

// Pretend the screen is wide enough for the table layout.
const useWideScreen = () => {
  window.matchMedia = vi.fn((query) => ({
    matches: query === "(min-width: 768px)",
    addEventListener() {},
    removeEventListener() {},
  }));
};

const renderApp = async (subs) => {
  getSubscriptions.mockResolvedValue(subs);
  render(<App />);
  await screen.findByRole("button", { name: `Actions for ${subs[0].name}` });
};

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
});

afterEach(() => {
  delete window.matchMedia;
});

describe("table layout (wide screens)", () => {
  beforeEach(useWideScreen);

  const rowNames = (table) =>
    within(table)
      .getAllByRole("rowheader")
      .map((th) => th.querySelector("p").textContent);

  test("shows one table and no cards, with a row per subscription", async () => {
    await renderApp([NETFLIX, SPOTIFY, PRIME]);

    const table = screen.getByRole("table", { name: "Your subscriptions" });
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Subscription", "Price", "Next renewal", "Status", "Actions"]);
    expect(rowNames(table)).toEqual(["Netflix", "Spotify", "Prime"]);

    const prime = within(table).getAllByRole("row")[3];
    expect(prime).toHaveTextContent("₹1,499.00per year · ₹124.92/mo");
    expect(prime).toHaveTextContent("Won't renew until resumed");
    expect(prime).toHaveTextContent("Paused");
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent("Renews tomorrow");
  });

  test("column headers sort, and say how", async () => {
    await renderApp([NETFLIX, SPOTIFY, PRIME]);
    const table = screen.getByRole("table", { name: "Your subscriptions" });
    const header = (name) => within(table).getByRole("columnheader", { name: new RegExp(name) });

    expect(header("Next renewal")).toHaveAttribute("aria-sort", "ascending");
    expect(header("Price")).toHaveAttribute("aria-sort", "none");

    userEvent.click(within(header("Price")).getByRole("button"));
    expect(header("Price")).toHaveAttribute("aria-sort", "descending");
    expect(rowNames(table)).toEqual(["Netflix", "Prime", "Spotify"]);
    // The sort select follows along.
    expect(screen.getByLabelText("Sort by")).toHaveValue("price-desc");

    userEvent.click(within(header("Price")).getByRole("button"));
    expect(header("Price")).toHaveAttribute("aria-sort", "ascending");
    expect(rowNames(table)).toEqual(["Spotify", "Prime", "Netflix"]);

    userEvent.click(within(header("Subscription")).getByRole("button"));
    expect(header("Subscription")).toHaveAttribute("aria-sort", "ascending");
    expect(rowNames(table)).toEqual(["Netflix", "Prime", "Spotify"]);
  });
});

describe("pagination", () => {
  const many = Array.from({ length: 23 }, (_, i) => ({
    id: i + 1,
    name: `Service ${String(i + 1).padStart(2, "0")}`,
    type: i < 3 ? "Music" : "OTT",
    price: 100,
    renewalDate: inDays(i + 1),
  }));
  const names = () =>
    screen.getAllByRole("article").map((a) => within(a).getByRole("heading").textContent);

  test("shows 10 at a time and moves between pages", async () => {
    await renderApp(many);

    expect(names()).toHaveLength(10);
    expect(names()[0]).toBe("Service 01");
    expect(screen.getByText("Showing 1–10 of 23")).toBeInTheDocument();

    userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(names()[0]).toBe("Service 11");
    expect(screen.getByText("Showing 11–20 of 23")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");

    userEvent.click(screen.getByRole("button", { name: "Page 3" }));
    expect(names()).toHaveLength(3);
    expect(screen.getByText("Showing 21–23 of 23")).toBeInTheDocument();
  });

  test("goes back to page 1 when a filter changes, and hides paging when it all fits", async () => {
    await renderApp(many);
    userEvent.click(screen.getByRole("button", { name: "Page 3" }));

    userEvent.selectOptions(screen.getByLabelText(/filter by type/i), "music");

    expect(names()).toEqual(["Service 01", "Service 02", "Service 03"]);
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();

    userEvent.selectOptions(screen.getByLabelText(/filter by type/i), "__all__");
    expect(names()[0]).toBe("Service 01");
    expect(screen.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
  });
});

test("an empty search result offers to clear the filters", async () => {
  await renderApp([NETFLIX, SPOTIFY]);
  userEvent.type(screen.getByLabelText("Search"), "zzz");

  expect(screen.getByText("No subscriptions match.")).toBeInTheDocument();
  userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(screen.getAllByRole("article")).toHaveLength(2);
  expect(screen.getByLabelText("Search")).toHaveValue("");
});
