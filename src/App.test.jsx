import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { getSubscriptions, createSubscription, deleteSubscription } from "./api";
import { actionsButton, chooseAction } from "./test/listActions";

vi.mock("./api");

const NETFLIX = { id: 1, name: "Netflix", type: "OTT", price: 199, renewalDate: "2099-01-01" };
const SPOTIFY = { id: 2, name: "Spotify", type: "Music", price: 119.5, renewalDate: null };

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  console.error.mockRestore();
});

test("shows a loading state, then the subscriptions and total", async () => {
  getSubscriptions.mockResolvedValue([NETFLIX, SPOTIFY]);
  render(<App />);

  expect(screen.getByText(/loading subscriptions/i)).toBeInTheDocument();
  expect(await screen.findByRole("heading", { name: "Netflix" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Spotify" })).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Monthly spend" })).toHaveTextContent("₹318.50 / month");
  expect(screen.getByText("No renewal date")).toBeInTheDocument();
  expect(screen.queryByText(/loading subscriptions/i)).not.toBeInTheDocument();
});

test("shows an empty state when there are no subscriptions", async () => {
  getSubscriptions.mockResolvedValue([]);
  render(<App />);

  expect(await screen.findByText(/no subscriptions yet/i)).toBeInTheDocument();
});

test("shows an error with a working retry when loading fails", async () => {
  getSubscriptions.mockRejectedValueOnce(new Error("Network Error"));
  getSubscriptions.mockResolvedValueOnce([NETFLIX]);
  render(<App />);

  expect(await screen.findByText(/couldn't load subscriptions/i)).toBeInTheDocument();
  userEvent.click(screen.getByRole("button", { name: /retry/i }));

  expect(await screen.findByRole("heading", { name: "Netflix" })).toBeInTheDocument();
  expect(screen.queryByText(/couldn't load subscriptions/i)).not.toBeInTheDocument();
});

test("blocks submission and shows field errors for an invalid form", async () => {
  getSubscriptions.mockResolvedValue([]);
  render(<App />);
  await screen.findByText(/no subscriptions yet/i);

  userEvent.click(screen.getByRole("button", { name: "Add" }));

  expect(screen.getByText("Name is required")).toBeInTheDocument();
  expect(screen.getByText("Type is required")).toBeInTheDocument();
  expect(screen.getByText("Enter a price")).toBeInTheDocument();
  expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
  expect(createSubscription).not.toHaveBeenCalled();
});

test("adds a subscription with a numeric price, clears the form and refetches", async () => {
  getSubscriptions.mockResolvedValueOnce([]).mockResolvedValueOnce([NETFLIX]);
  createSubscription.mockResolvedValue(NETFLIX);
  render(<App />);
  await screen.findByText(/no subscriptions yet/i);

  userEvent.type(screen.getByLabelText("Name"), "  Netflix ");
  userEvent.type(screen.getByLabelText("Type"), "OTT");
  userEvent.type(screen.getByLabelText("Price (₹)"), "199");
  userEvent.click(screen.getByRole("button", { name: "Add" }));

  expect(await screen.findByRole("heading", { name: "Netflix" })).toBeInTheDocument();
  expect(createSubscription).toHaveBeenCalledWith({
    name: "Netflix",
    type: "OTT",
    price: 199,
    renewalDate: null,
    billingCycle: "MONTHLY",
    status: "ACTIVE",
  });
  expect(screen.getByLabelText("Name")).toHaveValue("");
  expect(getSubscriptions).toHaveBeenCalledTimes(2);
});

test("shows an error when adding fails and keeps the form contents", async () => {
  getSubscriptions.mockResolvedValue([]);
  createSubscription.mockRejectedValue(new Error("500"));
  render(<App />);
  await screen.findByText(/no subscriptions yet/i);

  userEvent.type(screen.getByLabelText("Name"), "Netflix");
  userEvent.type(screen.getByLabelText("Type"), "OTT");
  userEvent.type(screen.getByLabelText("Price (₹)"), "199");
  userEvent.click(screen.getByRole("button", { name: "Add" }));

  expect(await screen.findByText(/couldn't add the subscription/i)).toBeInTheDocument();
  expect(screen.getByLabelText("Name")).toHaveValue("Netflix");
  expect(screen.getByRole("button", { name: "Add" })).toBeEnabled();
});

const deleteSpotify = () => {
  chooseAction("Spotify", "Delete");
  userEvent.click(screen.getByRole("button", { name: "Delete subscription" }));
};

test("asks for confirmation, then deletes a subscription by id", async () => {
  getSubscriptions.mockResolvedValueOnce([NETFLIX, SPOTIFY]).mockResolvedValueOnce([SPOTIFY]);
  deleteSubscription.mockResolvedValue({});
  render(<App />);
  await screen.findByRole("heading", { name: "Netflix" });

  chooseAction("Netflix", "Delete");
  const dialog = screen.getByRole("dialog", { name: "Delete Netflix?" });
  expect(deleteSubscription).not.toHaveBeenCalled();
  // Focus starts on the safe choice.
  expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();

  userEvent.click(within(dialog).getByRole("button", { name: "Delete subscription" }));

  await waitFor(() =>
    expect(screen.queryByRole("heading", { name: "Netflix" })).not.toBeInTheDocument(),
  );
  expect(deleteSubscription).toHaveBeenCalledWith(1);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  // The row is gone, so focus goes to the list's heading rather than being lost.
  expect(screen.getByRole("heading", { name: "Subscriptions" })).toHaveFocus();
});

test.each([
  ["the Cancel button", () => userEvent.click(screen.getByRole("button", { name: "Cancel" }))],
  ["Escape", () => fireEvent(screen.getByRole("dialog"), new Event("cancel"))],
])("cancelling the confirmation with %s keeps the subscription", async (_, cancel) => {
  getSubscriptions.mockResolvedValue([NETFLIX]);
  render(<App />);
  await screen.findByRole("heading", { name: "Netflix" });

  chooseAction("Netflix", "Delete");
  cancel();

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(actionsButton("Netflix")).toHaveFocus();
  expect(deleteSubscription).not.toHaveBeenCalled();
});

test("shows an error when deleting fails", async () => {
  getSubscriptions.mockResolvedValue([NETFLIX]);
  deleteSubscription.mockRejectedValue(new Error("500"));
  render(<App />);
  await screen.findByRole("heading", { name: "Netflix" });

  chooseAction("Netflix", "Delete");
  userEvent.click(screen.getByRole("button", { name: "Delete subscription" }));

  expect(await screen.findByText(/couldn't delete the subscription/i)).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Netflix" })).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

test("builds filter options from the data and filters case-insensitively", async () => {
  const hotstar = { id: 3, name: "Hotstar", type: " ott ", price: 299, renewalDate: null };
  getSubscriptions.mockResolvedValue([NETFLIX, SPOTIFY, hotstar]);
  render(<App />);
  await screen.findByRole("heading", { name: "Netflix" });

  const filter = screen.getByLabelText(/filter by type/i);
  const options = within(filter)
    .getAllByRole("option")
    .map((o) => o.textContent);
  expect(options).toEqual(["All (3)", "OTT (2)", "Music (1)"]);

  userEvent.selectOptions(filter, "ott");
  expect(screen.getByRole("heading", { name: "Netflix" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Hotstar" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Spotify" })).not.toBeInTheDocument();
});

test("resets the filter to All when the filtered type disappears", async () => {
  getSubscriptions.mockResolvedValueOnce([NETFLIX, SPOTIFY]).mockResolvedValueOnce([NETFLIX]);
  deleteSubscription.mockResolvedValue({});
  render(<App />);
  await screen.findByRole("heading", { name: "Spotify" });

  const filter = screen.getByLabelText(/filter by type/i);
  userEvent.selectOptions(filter, "music");
  expect(screen.queryByRole("heading", { name: "Netflix" })).not.toBeInTheDocument();

  deleteSpotify();

  expect(await screen.findByRole("heading", { name: "Netflix" })).toBeInTheDocument();
  expect(filter).toHaveDisplayValue("All (1)");
});
