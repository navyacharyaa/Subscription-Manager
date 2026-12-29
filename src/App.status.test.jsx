import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { getSubscriptions, updateSubscription } from "./api";
import { actionsButton, chooseAction } from "./test/listActions";

vi.mock("./api");

const inDays = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
};

const NETFLIX = {
  id: 1,
  name: "Netflix",
  type: "OTT",
  price: 649,
  renewalDate: inDays(2),
  billingCycle: "MONTHLY",
  status: "ACTIVE",
};
const SPOTIFY = {
  id: 2,
  name: "Spotify",
  type: "Music",
  price: 119,
  renewalDate: inDays(3),
  billingCycle: "MONTHLY",
  status: "PAUSED",
};
const PRIME = {
  id: 3,
  name: "Prime",
  type: "OTT",
  price: 1499,
  renewalDate: inDays(1),
  billingCycle: "YEARLY",
  status: "CANCELLED",
};
const ALL = [NETFLIX, SPOTIFY, PRIME];

const card = (name) => screen.getByRole("article", { name });
const cardNames = () =>
  screen.getAllByRole("article").map((a) => within(a).getByRole("heading").textContent);

const renderApp = async (subs = ALL) => {
  getSubscriptions.mockResolvedValue(subs);
  render(<App />);
  await screen.findByRole("heading", { name: subs[0].name });
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  console.error.mockRestore();
});

test("only active subscriptions count towards spend; the rest show as savings", async () => {
  await renderApp();

  // Only Netflix is active, so it alone makes up the monthly spend.
  expect(screen.getByRole("group", { name: "Monthly spend" })).toHaveTextContent("₹649.00 / month");
  // 119 + 1499/12 = 243.92
  const savings = screen.getByRole("group", { name: "Monthly savings" });
  expect(savings).toHaveTextContent("₹243.92 / month");
  expect(savings).toHaveTextContent("From 2 paused or cancelled");
});

test("marks paused and cancelled cards, without a renewal countdown", async () => {
  await renderApp();

  const spotify = within(card("Spotify"));
  expect(spotify.getByText("Paused")).toBeInTheDocument();
  expect(spotify.getByText("Won't renew until resumed")).toBeInTheDocument();
  expect(spotify.queryByText(/renews/i)).not.toBeInTheDocument();

  const prime = within(card("Prime"));
  expect(prime.getByText("Cancelled")).toBeInTheDocument();
  expect(prime.getByText("No further charges")).toBeInTheDocument();

  expect(within(card("Netflix")).getByText("Renews in 2 days")).toBeInTheDocument();
});

test("leaves inactive subscriptions out of upcoming renewals, even when due soon", async () => {
  await renderApp();
  const panel = screen.getByRole("region", { name: "Upcoming renewals" });
  const rows = within(panel).getAllByRole("listitem");
  expect(rows).toHaveLength(1);
  expect(rows[0]).toHaveTextContent("Netflix");
  expect(rows[0]).toHaveTextContent("Renews in 2 days");
  expect(rows[0]).toHaveTextContent("₹649.00");
});

test("sorts inactive subscriptions last by next renewal (ties by name)", async () => {
  await renderApp();
  expect(cardNames()).toEqual(["Netflix", "Prime", "Spotify"]);
});

// The menu offers the actions that fit the current status.
const menuItems = (name) => {
  userEvent.click(actionsButton(name));
  const items = screen.getAllByRole("menuitem").map((i) => i.textContent);
  userEvent.keyboard("{Escape}");
  return items;
};

describe("status actions in the menu", () => {
  test("pause sends the full subscription with the new status; focus returns to the menu", async () => {
    await renderApp([NETFLIX]);
    updateSubscription.mockResolvedValue({ ...NETFLIX, status: "PAUSED" });
    getSubscriptions.mockResolvedValue([{ ...NETFLIX, status: "PAUSED" }]);

    chooseAction("Netflix", "Pause");

    expect(await within(card("Netflix")).findByText("Paused")).toBeInTheDocument();
    expect(updateSubscription).toHaveBeenCalledWith(1, {
      name: "Netflix",
      type: "OTT",
      price: 649,
      renewalDate: NETFLIX.renewalDate,
      billingCycle: "MONTHLY",
      status: "PAUSED",
    });
    expect(actionsButton("Netflix")).toHaveFocus();
    expect(menuItems("Netflix")).toEqual(["Edit", "Resume", "Mark as cancelled", "Delete"]);
  });

  test("pausing or editing in a short month keeps the billing day", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 1, 10) });
    onTestFinished(() => vi.useRealTimers());
    const sub = { ...NETFLIX, renewalDate: "2026-01-31" };
    await renderApp([sub]);
    updateSubscription.mockResolvedValue({});
    getSubscriptions.mockResolvedValue([{ ...sub, status: "PAUSED" }]);

    chooseAction("Netflix", "Pause");
    expect(await within(card("Netflix")).findByText("Paused")).toBeInTheDocument();
    chooseAction("Netflix", "Edit");
    expect(screen.getByLabelText("Renewal date")).toHaveValue("2026-02-28");
    userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Netflix saved")).toBeInTheDocument();
    expect(updateSubscription).toHaveBeenCalledTimes(2);
    for (const [, body] of updateSubscription.mock.calls) {
      expect(body.renewalDate).toBe("2026-01-31");
    }
  });

  test("resume and mark as cancelled", async () => {
    await renderApp([SPOTIFY]);
    updateSubscription.mockResolvedValue({});

    getSubscriptions.mockResolvedValue([{ ...SPOTIFY, status: "ACTIVE" }]);
    chooseAction("Spotify", "Resume");
    expect(await within(card("Spotify")).findByText("Active")).toBeInTheDocument();
    expect(updateSubscription).toHaveBeenLastCalledWith(
      2,
      expect.objectContaining({ status: "ACTIVE" }),
    );

    getSubscriptions.mockResolvedValue([{ ...SPOTIFY, status: "CANCELLED" }]);
    chooseAction("Spotify", "Mark as cancelled");
    expect(await within(card("Spotify")).findByText("Cancelled")).toBeInTheDocument();
    expect(updateSubscription).toHaveBeenLastCalledWith(
      2,
      expect.objectContaining({ status: "CANCELLED" }),
    );
    expect(menuItems("Spotify")).toEqual(["Edit", "Reactivate", "Delete"]);
  });

  test("reactivate a cancelled subscription", async () => {
    await renderApp([NETFLIX, PRIME]);
    updateSubscription.mockResolvedValue({});
    getSubscriptions.mockResolvedValue([NETFLIX, { ...PRIME, status: "ACTIVE" }]);

    chooseAction("Prime", "Reactivate");

    expect(await within(card("Prime")).findByText("Active")).toBeInTheDocument();
    expect(updateSubscription).toHaveBeenCalledWith(
      3,
      expect.objectContaining({ status: "ACTIVE", billingCycle: "YEARLY", price: 1499 }),
    );
  });

  test("shows an error and keeps the status when the change fails", async () => {
    await renderApp([NETFLIX]);
    updateSubscription.mockRejectedValue(new Error("Network Error"));

    chooseAction("Netflix", "Pause");

    expect(await screen.findByText(/couldn't save your changes/i)).toBeInTheDocument();
    expect(within(card("Netflix")).getByText("Active")).toBeInTheDocument();
    expect(menuItems("Netflix")).toContain("Pause");
  });
});

test("filters by status with counts", async () => {
  await renderApp();
  const status = screen.getByLabelText("Status");
  const options = within(status)
    .getAllByRole("option")
    .map((o) => o.textContent);
  expect(options).toEqual(["All (3)", "Active (1)", "Paused (1)", "Cancelled (1)"]);

  userEvent.selectOptions(status, "CANCELLED");
  expect(cardNames()).toEqual(["Prime"]);
  expect(screen.getByText("Showing 1 of 3 subscriptions")).toBeInTheDocument();

  userEvent.selectOptions(status, "ACTIVE");
  expect(cardNames()).toEqual(["Netflix"]);
});

test("changes status from the edit form", async () => {
  await renderApp([NETFLIX]);
  updateSubscription.mockResolvedValue({});
  getSubscriptions.mockResolvedValue([{ ...NETFLIX, status: "CANCELLED" }]);

  chooseAction("Netflix", "Edit");
  const editor = within(screen.getByRole("dialog", { name: "Edit Netflix" }));
  expect(editor.getByLabelText("Status")).toHaveValue("ACTIVE");
  userEvent.selectOptions(editor.getByLabelText("Status"), "CANCELLED");
  userEvent.click(editor.getByRole("button", { name: "Save changes" }));

  expect(await screen.findByText("No further charges")).toBeInTheDocument();
  expect(updateSubscription).toHaveBeenCalledWith(
    1,
    expect.objectContaining({ status: "CANCELLED" }),
  );
  // The add form has no status field (new subscriptions start active), so only the filter
  // and, while it was open, the edit dialog had one.
  expect(screen.queryAllByLabelText("Status")).toHaveLength(1);
});
