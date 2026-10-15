import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { createSubscription, getSubscriptions, updateSubscription } from "./api";
import { actionsButton, chooseAction } from "./test/listActions";

vi.mock("./api");

const NETFLIX = {
  id: 1,
  name: "Netflix",
  type: "OTT",
  price: 649,
  renewalDate: "2099-01-01",
  billingCycle: "MONTHLY",
};
const GAME_PASS = {
  id: 2,
  name: "Game Pass",
  type: "Gaming",
  price: 1200,
  renewalDate: null,
  billingCycle: "YEARLY",
};

// The axios error shape for a 400 with the backend's per-field errors.
const validationError = (errors) =>
  Object.assign(new Error("Request failed with status code 400"), {
    response: { status: 400, data: { title: "Validation failed", errors } },
  });

const card = (name) => screen.getByRole("article", { name });

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  console.error.mockRestore();
});

describe("billing cycle", () => {
  test("shows prices per period and totals as monthly equivalents", async () => {
    getSubscriptions.mockResolvedValue([NETFLIX, GAME_PASS]);
    render(<App />);
    await screen.findByRole("heading", { name: "Netflix" });

    // 649 + 1200/12
    const spend = screen.getByRole("group", { name: "Monthly spend" });
    expect(spend).toHaveTextContent("₹749.00 / month");
    expect(spend).toHaveTextContent("₹8,988.00 / year");

    expect(card("Netflix")).toHaveTextContent("₹649.00per month");
    // Yearly plans show the yearly price and what that is per month.
    expect(card("Game Pass")).toHaveTextContent("₹1,200.00per year · ₹100.00/mo");
  });

  test("treats subscriptions without a billing cycle as monthly", async () => {
    getSubscriptions.mockResolvedValue([{ ...NETFLIX, billingCycle: undefined }]);
    render(<App />);
    await screen.findByRole("heading", { name: "Netflix" });
    expect(card("Netflix")).toHaveTextContent("₹649.00per month");
  });

  test("adds a yearly subscription", async () => {
    getSubscriptions.mockResolvedValueOnce([]).mockResolvedValueOnce([GAME_PASS]);
    createSubscription.mockResolvedValue(GAME_PASS);
    render(<App />);
    await screen.findByText(/no subscriptions yet/i);

    userEvent.type(screen.getByLabelText("Name"), "Game Pass");
    userEvent.type(screen.getByLabelText("Type"), "Gaming");
    userEvent.type(screen.getByLabelText("Price (₹)"), "1200");
    userEvent.selectOptions(screen.getByLabelText("Billed"), "YEARLY");
    userEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByRole("heading", { name: "Game Pass" })).toBeInTheDocument();
    expect(createSubscription).toHaveBeenCalledWith({
      name: "Game Pass",
      type: "Gaming",
      price: 1200,
      renewalDate: null,
      billingCycle: "YEARLY",
      status: "ACTIVE",
    });
    expect(screen.getByLabelText("Billed")).toHaveValue("MONTHLY"); // form reset
  });

  test("shows field errors returned by the server when adding", async () => {
    getSubscriptions.mockResolvedValue([]);
    createSubscription.mockRejectedValue(validationError({ name: "Name is too long" }));
    render(<App />);
    await screen.findByText(/no subscriptions yet/i);

    userEvent.type(screen.getByLabelText("Name"), "Netflix");
    userEvent.type(screen.getByLabelText("Type"), "OTT");
    userEvent.type(screen.getByLabelText("Price (₹)"), "649");
    userEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByText("Name is too long")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Name")).toHaveValue("Netflix");
    // Field errors replace the generic banner.
    expect(screen.queryByText(/couldn't add the subscription/i)).not.toBeInTheDocument();
  });
});

describe("editing", () => {
  const openEditor = async () => {
    getSubscriptions.mockResolvedValue([NETFLIX, GAME_PASS]);
    render(<App />);
    await screen.findByRole("heading", { name: "Netflix" });
    chooseAction("Netflix", "Edit");
    return within(screen.getByRole("dialog", { name: "Edit Netflix" }));
  };

  test("opens a pre-filled form in a dialog with focus on the name", async () => {
    const editor = await openEditor();

    expect(editor.getByLabelText("Name")).toHaveValue("Netflix");
    expect(editor.getByLabelText("Name")).toHaveFocus();
    expect(editor.getByLabelText("Type")).toHaveValue("OTT");
    expect(editor.getByLabelText("Price (₹)")).toHaveValue(649);
    expect(editor.getByLabelText("Billed")).toHaveValue("MONTHLY");
    expect(editor.getByLabelText("Renewal date")).toHaveValue("2099-01-01");
    // The add form keeps its own, separate fields.
    expect(screen.getAllByLabelText("Name")).toHaveLength(2);
  });

  test("saves the changes, refreshes the list and returns focus to the menu", async () => {
    const editor = await openEditor();
    const updated = { ...NETFLIX, name: "Netflix Premium", price: 7788, billingCycle: "YEARLY" };
    updateSubscription.mockResolvedValue(updated);
    getSubscriptions.mockResolvedValue([updated, GAME_PASS]);

    userEvent.clear(editor.getByLabelText("Name"));
    userEvent.type(editor.getByLabelText("Name"), "Netflix Premium");
    userEvent.clear(editor.getByLabelText("Price (₹)"));
    userEvent.type(editor.getByLabelText("Price (₹)"), "7788");
    userEvent.selectOptions(editor.getByLabelText("Billed"), "YEARLY");
    userEvent.click(editor.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("heading", { name: "Netflix Premium" })).toBeInTheDocument();
    expect(updateSubscription).toHaveBeenCalledWith(1, {
      name: "Netflix Premium",
      type: "OTT",
      price: 7788,
      renewalDate: "2099-01-01",
      billingCycle: "YEARLY",
      status: "ACTIVE",
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(actionsButton("Netflix Premium")).toHaveFocus();
    expect(card("Netflix Premium")).toHaveTextContent("₹7,788.00per year");
  });

  test.each([
    [
      "the Cancel button",
      (editor) => userEvent.click(editor.getByRole("button", { name: "Cancel" })),
    ],
    // Escape makes the browser fire "cancel" on the dialog.
    ["Escape", () => fireEvent(screen.getByRole("dialog"), new Event("cancel"))],
  ])("cancelling with %s discards changes", async (_, cancel) => {
    const editor = await openEditor();
    userEvent.type(editor.getByLabelText("Name"), " changed");

    cancel(editor);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Netflix" })).toBeInTheDocument();
    expect(actionsButton("Netflix")).toHaveFocus();
    expect(updateSubscription).not.toHaveBeenCalled();
  });

  test("starts fresh each time it opens", async () => {
    const editor = await openEditor();
    userEvent.type(editor.getByLabelText("Name"), " changed");
    userEvent.click(editor.getByRole("button", { name: "Cancel" }));

    chooseAction("Netflix", "Edit");
    const again = within(screen.getByRole("dialog", { name: "Edit Netflix" }));
    expect(again.getByLabelText("Name")).toHaveValue("Netflix");
  });

  test("validates before saving", async () => {
    const editor = await openEditor();
    userEvent.clear(editor.getByLabelText("Name"));
    userEvent.click(editor.getByRole("button", { name: "Save changes" }));

    expect(editor.getByText("Name is required")).toBeInTheDocument();
    expect(updateSubscription).not.toHaveBeenCalled();
  });

  test("keeps the dialog open and shows the server's field errors", async () => {
    const editor = await openEditor();
    updateSubscription.mockRejectedValue(
      validationError({ price: "Price must have at most 2 decimals" }),
    );

    userEvent.click(editor.getByRole("button", { name: "Save changes" }));

    expect(await editor.findByText("Price must have at most 2 decimals")).toBeInTheDocument();
    expect(editor.getByLabelText("Price (₹)")).toHaveAttribute("aria-invalid", "true");
    expect(editor.getByRole("button", { name: "Save changes" })).toBeEnabled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  test("shows the error banner when saving fails for another reason", async () => {
    const editor = await openEditor();
    updateSubscription.mockRejectedValue(new Error("Network Error"));

    userEvent.click(editor.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText(/couldn't save your changes/i)).toBeInTheDocument();
    await waitFor(() => expect(editor.getByRole("button", { name: "Save changes" })).toBeEnabled());
    expect(editor.getByLabelText("Name")).toHaveValue("Netflix");
  });
});
