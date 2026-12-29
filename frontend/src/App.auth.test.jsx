import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { getSubscriptions, login, register } from "./api";
import { expireSession, getSession, setSession } from "./session";

vi.mock("./api");

const ASHA = { token: "asha-token", user: { id: "asha", email: "asha@example.com" } };
const RAVI = { token: "ravi-token", user: { id: "ravi", email: "ravi@example.com" } };

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  setSession(null);
  getSubscriptions.mockResolvedValue([]);
});

const fillIn = (email, password) => {
  userEvent.type(screen.getByLabelText("Email"), email);
  userEvent.type(screen.getByLabelText("Password"), password);
};
const click = (name) => userEvent.click(screen.getByRole("button", { name }));

test("signed out: shows sign in and loads nothing", () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  expect(getSubscriptions).not.toHaveBeenCalled();
});

test("signs in, remembers it, and signs out", async () => {
  login.mockResolvedValue(ASHA);
  render(<App />);
  fillIn(" asha@example.com ", "correct horse");
  click("Sign in");

  expect(await screen.findByText("asha@example.com")).toBeInTheDocument();
  expect(login).toHaveBeenCalledWith({ email: "asha@example.com", password: "correct horse" });
  expect(JSON.parse(localStorage.getItem("session"))).toEqual(ASHA);

  click("Sign out");
  expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  expect(localStorage.getItem("session")).toBeNull();
});

test("explains a wrong password and an unreachable server", async () => {
  render(<App />);
  fillIn("asha@example.com", "wrong password");
  login.mockRejectedValueOnce({ response: { status: 401, data: {} } });
  click("Sign in");
  expect(await screen.findByText("Wrong email or password.")).toBeInTheDocument();

  login.mockRejectedValueOnce(new Error("Network Error"));
  click("Sign in");
  expect(await screen.findByText(/couldn't reach the server/i)).toBeInTheDocument();
});

test("says how long to wait after too many attempts", async () => {
  render(<App />);
  fillIn("asha@example.com", "wrong password");
  const detail = "Too many sign-in attempts. Try again in 15 minutes.";
  login.mockRejectedValueOnce({ response: { status: 429, data: { detail } } });
  click("Sign in");
  expect(await screen.findByText(detail)).toBeInTheDocument();
});

test("creates an account, showing problems next to their fields", async () => {
  render(<App />);
  click("Create an account");
  fillIn("asha@example.com", "short");
  click("Create account");
  expect(screen.getByText("Password must be at least 8 characters")).toBeInTheDocument();
  expect(screen.getByLabelText("Password")).toHaveFocus();
  expect(register).not.toHaveBeenCalled();

  userEvent.type(screen.getByLabelText("Password"), "er password");
  register.mockRejectedValueOnce({
    response: {
      status: 409,
      data: { errors: { email: "An account with this email already exists" } },
    },
  });
  click("Create account");
  expect(await screen.findByText("An account with this email already exists")).toBeInTheDocument();
  expect(screen.getByLabelText("Email")).toHaveFocus();

  register.mockResolvedValueOnce(ASHA);
  click("Create account");
  expect(await screen.findByRole("heading", { name: "Your subscriptions" })).toBeInTheDocument();
});

test("an expired session returns to sign in and says why", async () => {
  setSession(ASHA);
  render(<App />);
  await screen.findByText("Start tracking your subscriptions");

  act(() => expireSession("an-older-token")); // a late reply to a previous session
  expect(getSession()).toEqual(ASHA);
  act(() => expireSession(ASHA.token));
  expect(screen.getByText(/your session has expired/i)).toBeInTheDocument();
});

test("switching accounts never shows the previous user's data", async () => {
  setSession(ASHA);
  localStorage.setItem("monthly-budget:asha", "1000");
  getSubscriptions.mockResolvedValue([{ id: 1, name: "Netflix", type: "OTT", price: 649 }]);
  render(<App />);
  await screen.findByRole("heading", { name: "Netflix" });
  expect(screen.getByText(/left of ₹1,000.00/)).toBeInTheDocument();

  getSubscriptions.mockResolvedValue([{ id: 2, name: "Spotify", type: "Music", price: 119 }]);
  act(() => setSession(RAVI));
  expect(screen.queryByText("Netflix")).not.toBeInTheDocument();
  await screen.findByRole("heading", { name: "Spotify" });
  expect(screen.getByRole("button", { name: "Set a monthly budget" })).toBeInTheDocument();
});
