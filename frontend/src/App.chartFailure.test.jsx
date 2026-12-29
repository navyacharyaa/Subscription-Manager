import { render, screen } from "@testing-library/react";
import App from "./App";
import { getSubscriptions } from "./api";

vi.mock("./api");
// Simulates the lazy chart chunk failing to load.
vi.mock("./components/SpendChart", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  console.error.mockRestore();
});

test("a failed chart load shows a message and leaves the rest of the app working", async () => {
  getSubscriptions.mockResolvedValue([
    { id: 1, name: "Netflix", type: "OTT", price: 199, renewalDate: null },
  ]);
  render(<App />);

  // The message appears once the lazy import fails, which can take over a second when the whole
  // suite runs in parallel, so wait longer than findBy's 1s default.
  expect(
    await screen.findByText(/spending chart couldn't be loaded/i, {}, { timeout: 5000 }),
  ).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Netflix" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Add subscription" })).toBeInTheDocument();
});
