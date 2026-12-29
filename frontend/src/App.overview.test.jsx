import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { getSubscriptions } from "./api";
import SpendChart from "./components/SpendChart";

vi.mock("./api");

const inDays = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
};

const SUBS = [
  { id: 1, name: "Netflix", type: "OTT", price: 649, renewalDate: inDays(1), status: "ACTIVE" },
  { id: 2, name: "Spotify", type: "Music", price: 119, renewalDate: inDays(5), status: "ACTIVE" },
  {
    id: 3,
    name: "Prime",
    type: "OTT",
    price: 1200,
    billingCycle: "YEARLY",
    renewalDate: inDays(60),
    status: "PAUSED",
  },
];

const renderApp = async (subs = SUBS) => {
  getSubscriptions.mockResolvedValue(subs);
  render(<App />);
  if (subs.length) await screen.findByRole("heading", { name: subs[0].name });
  else await screen.findByText(/no subscriptions yet/i);
};

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
});

test("summary cards show spend, counts, what's due and savings", async () => {
  await renderApp();

  const stat = (name) => screen.getByRole("group", { name });
  expect(stat("Monthly spend")).toHaveTextContent("₹768.00 / month");
  expect(stat("Monthly spend")).toHaveTextContent("₹9,216.00 / year");
  expect(stat("Active subscriptions")).toHaveTextContent("2");
  expect(stat("Active subscriptions")).toHaveTextContent("1 paused · 0 cancelled");
  expect(stat("Renewing in 7 days")).toHaveTextContent("2");
  expect(stat("Renewing in 7 days")).toHaveTextContent("₹768.00 due · 1 within 3 days");
  expect(stat("Monthly savings")).toHaveTextContent("₹100.00 / month");
  expect(stat("Monthly savings")).toHaveTextContent("From 1 paused or cancelled");
});

test("highlights renewals within 3 days, and only those", async () => {
  await renderApp();
  const alert = screen.getByText("Netflix renews soon").closest("div").parentElement;

  expect(alert).toHaveTextContent("Netflix: renews tomorrow · ₹649.00");
  expect(alert).not.toHaveTextContent("Spotify");
  expect(within(alert).getByRole("link", { name: "Review" })).toHaveAttribute("href", "#renewals");
});

test("says how many renew soon when it's more than one", async () => {
  await renderApp([SUBS[0], { ...SUBS[1], renewalDate: inDays(0) }]);
  expect(screen.getByText("2 subscriptions renew in the next 3 days")).toBeInTheDocument();
});

test("shows no alert when nothing renews within 3 days", async () => {
  await renderApp([{ ...SUBS[1] }]);
  expect(screen.queryByText(/renews? soon|renew in the next/)).not.toBeInTheDocument();
});

test("the empty state invites you to add a subscription", async () => {
  Element.prototype.scrollIntoView = vi.fn();
  await renderApp([]);

  expect(screen.getByText("Start tracking your subscriptions")).toBeInTheDocument();
  userEvent.click(screen.getByRole("button", { name: "Add your first subscription" }));
  expect(screen.getByLabelText("Name")).toHaveFocus();
});

test("a failed load doesn't look like an empty list", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => console.error.mockRestore());
  getSubscriptions.mockRejectedValue(new Error("Network Error"));
  render(<App />);

  expect(await screen.findByText(/couldn't load subscriptions/i)).toBeInTheDocument();
  expect(screen.queryByText("Start tracking your subscriptions")).not.toBeInTheDocument();
  expect(screen.queryByText(/add a subscription to see/i)).not.toBeInTheDocument();
});

test("projects 12 months of charges in an accessible table", async () => {
  // A fixed day near month end: Spotify has already been charged this month, Netflix hasn't.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 28) });
  onTestFinished(() => vi.useRealTimers());
  await renderApp([
    { ...SUBS[0], renewalDate: "2026-12-29" },
    { ...SUBS[1], renewalDate: "2027-01-02" },
    SUBS[2],
  ]);
  const card = screen.getByRole("region", { name: "Projected charges" });

  const table = await within(card).findByRole("table", { name: "Projected charges by month" });
  // A header row plus one row per month.
  expect(within(table).getAllByRole("row")).toHaveLength(13);
  // Netflix × 12 + Spotify × 11 (December's charge has passed). Prime is paused.
  expect(card).toHaveTextContent("Still to come, Dec 2026 – Nov 2027: ₹9,097.00");
});

test("notes when undated yearly plans were spread across months", async () => {
  await renderApp([{ id: 9, name: "Domain", type: "Web", price: 1200, billingCycle: "YEARLY" }]);
  const card = screen.getByRole("region", { name: "Projected charges" });
  expect(card).toHaveTextContent("Yearly plans without a renewal date are spread evenly.");
  const table = await within(card).findByRole("table");
  expect(within(table).getAllByText("₹100.00 (includes estimates)")).toHaveLength(12);
});

describe("spending by category", () => {
  test("lists each category with its monthly amount and share", async () => {
    await renderApp();
    const list = await screen.findByRole("list", { name: "Monthly spend by category" });
    const items = within(list).getAllByRole("listitem");
    const expected = [
      ["OTT", "₹649.00", "85%"],
      ["Music", "₹119.00", "15%"],
    ];
    expect(items).toHaveLength(expected.length);
    expected.forEach((texts, i) => {
      for (const text of texts) expect(items[i]).toHaveTextContent(text);
    });
  });

  test("groups categories beyond the top five as Other", () => {
    const data = ["A", "B", "C", "D", "E", "F", "G"].map((name, i) => ({
      key: name.toLowerCase(),
      name,
      value: 70 - i * 10,
      count: 1,
    }));
    render(<SpendChart data={data} />);
    const names = within(screen.getByRole("list"))
      .getAllByRole("listitem")
      .map((li) => li.firstChild.nextSibling.textContent);
    expect(names).toEqual(["A", "B", "C", "D", "E", "Other"]);
    // F (20) + G (10)
    expect(within(screen.getByRole("list")).getAllByRole("listitem")[5]).toHaveTextContent(
      "₹30.00",
    );
  });
});
