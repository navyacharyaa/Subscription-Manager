import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Menu from "./Menu";
import Pagination from "./Pagination";

describe("Menu", () => {
  const setup = () => {
    const chosen = [];
    const items = ["Edit", "Pause", "Delete"].map((label) => ({
      label,
      onSelect: () => chosen.push(label),
    }));
    render(<Menu id="m" label="Actions for Netflix" items={items} />);
    return { button: screen.getByRole("button", { name: "Actions for Netflix" }), chosen };
  };
  const focused = () => document.activeElement.textContent;

  test("is a menu button that opens on the first item", () => {
    const { button } = setup();
    expect(button).toHaveAttribute("aria-haspopup", "menu");
    expect(button).toHaveAttribute("aria-expanded", "false");

    userEvent.click(button);

    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu", { name: "Actions for Netflix" })).toBeInTheDocument();
    expect(screen.getAllByRole("menuitem").map((i) => i.textContent)).toEqual([
      "Edit",
      "Pause",
      "Delete",
    ]);
    expect(focused()).toBe("Edit");
  });

  test("arrow keys move and wrap; Home and End jump", () => {
    const { button } = setup();
    userEvent.click(button);
    const menu = screen.getByRole("menu");

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(focused()).toBe("Pause");
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(focused()).toBe("Edit");
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(focused()).toBe("Delete");
    fireEvent.keyDown(menu, { key: "Home" });
    expect(focused()).toBe("Edit");
    fireEvent.keyDown(menu, { key: "End" });
    expect(focused()).toBe("Delete");
  });

  test("opens from the keyboard: Enter or ↓ on the first item, ↑ on the last", () => {
    const { button } = setup();
    fireEvent.keyDown(button, { key: "ArrowUp" });
    expect(focused()).toBe("Delete");
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });

    fireEvent.keyDown(button, { key: "Enter" });
    expect(focused()).toBe("Edit");
  });

  test("Escape closes it and returns focus to the button", () => {
    const { button } = setup();
    userEvent.click(button);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  test("choosing an item closes it, refocuses the button, then runs the action", () => {
    const { button, chosen } = setup();
    userEvent.click(button);
    userEvent.click(screen.getByRole("menuitem", { name: "Pause" }));
    expect(chosen).toEqual(["Pause"]);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  test("closes on Tab and on clicks outside", () => {
    const { button } = setup();
    userEvent.click(button);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Tab" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    userEvent.click(button);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});

describe("Pagination", () => {
  const pages = () =>
    screen.getByRole("navigation", { name: "Pagination" }).textContent.replace(/\s+/g, " ").trim();

  test("renders nothing for a single page", () => {
    const { container } = render(<Pagination page={1} pageCount={1} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  test("marks the current page and disables Previous on the first page", () => {
    render(<Pagination page={1} pageCount={3} onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled();
  });

  test("shows every page when there are few, and compresses long ranges", () => {
    const { rerender } = render(<Pagination page={1} pageCount={7} onChange={() => {}} />);
    expect(pages()).toBe("1234567");
    rerender(<Pagination page={6} pageCount={12} onChange={() => {}} />);
    expect(pages()).toBe("1…567…12");
    rerender(<Pagination page={1} pageCount={12} onChange={() => {}} />);
    expect(pages()).toBe("12…12");
  });

  test("reports the page chosen", () => {
    const onChange = vi.fn();
    render(<Pagination page={2} pageCount={3} onChange={onChange} />);
    userEvent.click(screen.getByRole("button", { name: "Next page" }));
    userEvent.click(screen.getByRole("button", { name: "Page 1" }));
    expect(onChange.mock.calls).toEqual([[3], [1]]);
  });
});
