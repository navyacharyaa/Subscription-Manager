import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { deleteSubscription, getSubscriptions, updateSubscription } from "./api";
import { chooseAction } from "./test/listActions";

vi.mock("./api");

const NETFLIX = { id: 1, name: "Netflix", type: "OTT", price: 649, renewalDate: "2099-01-01" };
const SPOTIFY = { ...NETFLIX, id: 2, name: "Spotify", type: "Music", status: "PAUSED" };
const PRIME = { ...NETFLIX, id: 3, name: "Prime", status: "CANCELLED" };

const toasts = () => screen.getByRole("status", { name: "Notifications" });

const renderApp = async (subs) => {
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

test("confirms a saved edit", async () => {
  await renderApp([NETFLIX]);
  updateSubscription.mockResolvedValue({});
  chooseAction("Netflix", "Edit");
  userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save changes" }));
  await waitFor(() => expect(toasts()).toHaveTextContent("Netflix saved"));
});

test("confirms a delete", async () => {
  await renderApp([NETFLIX]);
  deleteSubscription.mockResolvedValue({});
  getSubscriptions.mockResolvedValue([]);
  chooseAction("Netflix", "Delete");
  userEvent.click(screen.getByRole("button", { name: "Delete subscription" }));
  await waitFor(() => expect(toasts()).toHaveTextContent("Netflix deleted"));
});

test.each([
  [NETFLIX, "Pause", "Netflix paused"],
  [NETFLIX, "Mark as cancelled", "Netflix marked as cancelled"],
  [SPOTIFY, "Resume", "Spotify resumed"],
  [PRIME, "Reactivate", "Prime reactivated"],
])("confirms status changes: %#", async (sub, action, message) => {
  await renderApp([sub]);
  updateSubscription.mockResolvedValue({});
  chooseAction(sub.name, action);
  await waitFor(() => expect(toasts()).toHaveTextContent(message));
});

test("doesn't confirm when the change fails", async () => {
  await renderApp([NETFLIX]);
  updateSubscription.mockRejectedValue(new Error("Network Error"));
  chooseAction("Netflix", "Pause");
  expect(await screen.findByText(/couldn't save your changes/i)).toBeInTheDocument();
  expect(toasts()).toBeEmptyDOMElement();
});
