import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Opens a subscription's actions menu and chooses an item, e.g. chooseAction("Netflix", "Edit").
export const chooseAction = (name, item) => {
  userEvent.click(screen.getByRole("button", { name: `Actions for ${name}` }));
  userEvent.click(screen.getByRole("menuitem", { name: item }));
};

export const actionsButton = (name) => screen.getByRole("button", { name: `Actions for ${name}` });

// Opens the add dialog from the top bar and returns a `within` scope for it.
export const openAddDialog = () => {
  userEvent.click(screen.getByRole("button", { name: "Add subscription" }));
  return within(screen.getByRole("dialog", { name: "Add a subscription" }));
};
