import { fireEvent, render, screen, within } from "@testing-library/react";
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

const SUBS = [
  { id: 1, name: "Netflix", type: "OTT", price: 649, renewalDate: inDays(1), status: "ACTIVE" },
  { id: 2, name: "Spotify", type: "Music", price: 119, renewalDate: inDays(5), status: "ACTIVE" },
  { id: 3, name: "Prime", type: "OTT", price: 299, renewalDate: inDays(20), status: "ACTIVE" },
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
  delete document.documentElement.dataset.theme;
});

test("has a skip link, a main landmark, one h1, and section navigation", async () => {
  await renderApp();

  expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
  expect(screen.getByRole("main")).toHaveAttribute("id", "main");
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

  // The desktop sidebar's nav (the drawer's copy only renders while open).
  const nav = screen.getByRole("navigation", { name: "Main" });
  const links = within(nav).getAllByRole("link");
  expect(links.map((l) => [l.textContent, l.getAttribute("href")])).toEqual([
    ["Overview", "#overview"],
    ["Upcoming renewals", "#renewals"],
    ["Subscriptions", "#subscriptions"],
    ["Import and export", "#data"],
  ]);
  for (const href of ["#overview", "#renewals", "#subscriptions", "#data"]) {
    expect(document.querySelector(href)).toBeInTheDocument();
  }
  // Without scrolling (and in jsdom), the first section is the current one.
  expect(links[0]).toHaveAttribute("aria-current", "location");
});

test("search lives in the top bar and filters the list", async () => {
  await renderApp();
  const search = within(screen.getByRole("search")).getByLabelText("Search");

  userEvent.type(search, "spot");

  expect(
    screen.getAllByRole("article").map((a) => within(a).getByRole("heading").textContent),
  ).toEqual(["Spotify"]);
});

test("Add subscription opens a dialog with focus on the name, and returns focus on close", async () => {
  await renderApp();
  const addButton = screen.getByRole("button", { name: "Add subscription" });
  addButton.focus();

  userEvent.click(addButton);

  const dialog = screen.getByRole("dialog", { name: "Add a subscription" });
  expect(within(dialog).getByLabelText("Name")).toHaveFocus();
  userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(addButton).toHaveFocus();
});

describe("notifications", () => {
  test("announce the number of upcoming renewals and list them", async () => {
    await renderApp();
    const bell = screen.getByRole("button", { name: "Notifications, 2 upcoming renewals" });
    expect(bell).toHaveAttribute("aria-expanded", "false");

    userEvent.click(bell);

    expect(bell).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById(bell.getAttribute("aria-controls"));
    const rows = within(panel)
      .getAllByRole("listitem")
      .map((li) => li.textContent);
    expect(rows).toEqual(["NNetflixRenews tomorrow₹649.00", "SSpotifyRenews in 5 days₹119.00"]);
    expect(within(panel).getByRole("link", { name: "View upcoming renewals" })).toHaveAttribute(
      "href",
      "#renewals",
    );
  });

  test("close on Escape (returning focus to the bell) and on outside clicks", async () => {
    await renderApp();
    const bell = screen.getByRole("button", { name: /^Notifications/ });

    userEvent.click(bell);
    userEvent.keyboard("{Escape}");
    expect(bell).toHaveAttribute("aria-expanded", "false");
    expect(bell).toHaveFocus();

    userEvent.click(bell);
    fireEvent.pointerDown(document.body);
    expect(bell).toHaveAttribute("aria-expanded", "false");
  });

  test("say so when nothing is due", async () => {
    await renderApp([{ ...SUBS[2] }]);
    const bell = screen.getByRole("button", { name: "Notifications" });
    userEvent.click(bell);
    expect(screen.getAllByText("Nothing renews in the next 7 days.").length).toBeGreaterThan(0);
  });
});

test("the theme switch changes and remembers the theme", async () => {
  await renderApp();
  const group = within(screen.getByRole("navigation", { name: "Main" }).parentElement).getByRole(
    "group",
    { name: "Theme" },
  );

  userEvent.click(within(group).getByRole("button", { name: "Dark" }));

  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(localStorage.getItem("theme")).toBe("dark");
  expect(within(group).getByRole("button", { name: "Dark" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("the menu button opens the navigation drawer, which closes after following a link", async () => {
  await renderApp();
  const menuButton = screen.getByRole("button", { name: "Open menu" });

  userEvent.click(menuButton);

  const drawer = screen.getByRole("dialog", { name: "Menu" });
  expect(menuButton).toHaveAttribute("aria-expanded", "true");
  userEvent.click(within(drawer).getByRole("link", { name: "Subscriptions" }));
  expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();
  expect(menuButton).toHaveAttribute("aria-expanded", "false");

  userEvent.click(menuButton);
  userEvent.click(
    within(screen.getByRole("dialog", { name: "Menu" })).getByRole("button", {
      name: "Close menu",
    }),
  );
  expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();
});
