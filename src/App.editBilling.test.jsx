import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { createSubscription, getSubscriptions, updateSubscription } from "./api";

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

    expect(within(card("Netflix")).getByText("₹649.00 / month")).toBeInTheDocument();
    expect(within(card("Game Pass")).getByText(/₹1,200.00 \/ year/)).toBeInTheDocument();
    expect(within(card("Game Pass")).getByText("(₹100.00 / month)")).toBeInTheDocument();
  });

  test("treats subscriptions without a billing cycle as monthly", async () => {
    getSubscriptions.mockResolvedValue([{ ...NETFLIX, billingCycle: undefined }]);
    render(<App />);
    await screen.findByRole("heading", { name: "Netflix" });
    expect(within(card("Netflix")).getByText("₹649.00 / month")).toBeInTheDocument();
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
    userEvent.click(await screen.findByRole("button", { name: "Edit Netflix" }));
    return within(card("Netflix"));
  };

  test("opens a pre-filled form in the card with focus on the name", async () => {
    const editor = await openEditor();

    expect(editor.getByLabelText("Name")).toHaveValue("Netflix");
    expect(editor.getByLabelText("Name")).toHaveFocus();
    expect(editor.getByLabelText("Type")).toHaveValue("OTT");
    expect(editor.getByLabelText("Price (₹)")).toHaveValue(649);
    expect(editor.getByLabelText("Billed")).toHaveValue("MONTHLY");
    expect(editor.getByLabelText("Renewal date")).toHaveValue("2099-01-01");
    // The add form at the top keeps its own, separate fields.
    expect(screen.getAllByLabelText("Name")).toHaveLength(2);
  });

  test("saves the changes, refreshes the list and returns focus to Edit", async () => {
    const editor = await openEditor();
    const updated = { ...NETFLIX, name: "Netflix Premium", price: 7788, billingCycle: "YEARLY" };
    updateSubscription.mockResolvedValue(updated);
    getSubscriptions.mockResolvedValue([updated, GAME_PASS]);

    userEvent.clear(editor.getByLabelText("Name"));
    userEvent.type(editor.getByLabelText("Name"), "Netflix Premium");
    userEvent.clear(editor.getByLabelText("Price (₹)"));
    userEvent.type(editor.getByLabelText("Price (₹)"), "7788");
    userEvent.selectOptions(editor.getByLabelText("Billed"), "YEARLY");
    userEvent.click(editor.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("heading", { name: "Netflix Premium" })).toBeInTheDocument();
    expect(updateSubscription).toHaveBeenCalledWith(1, {
      name: "Netflix Premium",
      type: "OTT",
      price: 7788,
      renewalDate: "2099-01-01",
      billingCycle: "YEARLY",
      status: "ACTIVE",
    });
    expect(screen.getByRole("button", { name: "Edit Netflix Premium" })).toHaveFocus();
    expect(within(card("Netflix Premium")).getByText(/₹7,788.00 \/ year/)).toBeInTheDocument();
  });

  test.each([
    [
      "the Cancel button",
      (editor) => userEvent.click(editor.getByRole("button", { name: "Cancel" })),
    ],
    ["Escape", () => userEvent.keyboard("{Escape}")],
  ])("cancelling with %s discards changes", async (_, cancel) => {
    const editor = await openEditor();
    userEvent.type(editor.getByLabelText("Name"), " changed");

    cancel(editor);

    expect(screen.getByRole("heading", { name: "Netflix" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit Netflix" })).toHaveFocus();
    expect(updateSubscription).not.toHaveBeenCalled();
  });

  test("validates before saving", async () => {
    const editor = await openEditor();
    userEvent.clear(editor.getByLabelText("Name"));
    userEvent.click(editor.getByRole("button", { name: "Save" }));

    expect(editor.getByText("Name is required")).toBeInTheDocument();
    expect(updateSubscription).not.toHaveBeenCalled();
  });

  test("keeps the form open and shows the server's field errors", async () => {
    const editor = await openEditor();
    updateSubscription.mockRejectedValue(
      validationError({ price: "Price must have at most 2 decimals" }),
    );

    userEvent.click(editor.getByRole("button", { name: "Save" }));

    expect(await editor.findByText("Price must have at most 2 decimals")).toBeInTheDocument();
    expect(editor.getByLabelText("Price (₹)")).toHaveAttribute("aria-invalid", "true");
    expect(editor.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  test("shows the error banner when saving fails for another reason", async () => {
    const editor = await openEditor();
    updateSubscription.mockRejectedValue(new Error("Network Error"));

    userEvent.click(editor.getByRole("button", { name: "Save" }));

    expect(await screen.findByText(/couldn't save your changes/i)).toBeInTheDocument();
    await waitFor(() => expect(editor.getByRole("button", { name: "Save" })).toBeEnabled());
    expect(editor.getByLabelText("Name")).toHaveValue("Netflix");
  });
});
