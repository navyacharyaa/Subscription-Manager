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

  expect(await screen.findByText(/spending chart couldn't be loaded/i)).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Netflix" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
});
