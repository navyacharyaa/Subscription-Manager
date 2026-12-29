import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import Avatar from "./Avatar";
import Badge from "./Badge";
import Button from "./Button";
import Modal from "./Modal";
import { ToastProvider } from "./Toast";
import { useToast } from "./useToast";

describe("Button", () => {
  test("defaults to type=button so it never submits a form by accident", () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("type", "button");
  });

  test("passes through props such as disabled and aria-label", () => {
    render(<Button size="icon" aria-label="Notifications" disabled />);
    expect(screen.getByRole("button", { name: "Notifications" })).toBeDisabled();
  });
});

describe("Badge", () => {
  test("shows its text; the dot is decorative", () => {
    const { container } = render(<Badge tone="success">Active</Badge>);
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
  });
});

describe("Avatar", () => {
  test("shows the first letter or digit, uppercased, and is hidden from screen readers", () => {
    const { container, rerender } = render(<Avatar name="  netflix" />);
    expect(container.textContent).toBe("N");
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
    rerender(<Avatar name="(1Password)" />);
    expect(container.textContent).toBe("1");
    rerender(<Avatar name="" />);
    expect(container.textContent).toBe("?");
  });

  test("gives the same name the same colour", () => {
    const { container, rerender } = render(<Avatar name="Spotify" />);
    const first = container.firstChild.className;
    rerender(<Avatar name="Spotify" />);
    expect(container.firstChild.className).toBe(first);
  });
});

function ModalHarness({ onClose = () => {} }) {
  const [open, setOpen] = useState(false);
  const close = () => {
    onClose();
    setOpen(false);
  };
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Modal
        open={open}
        onClose={close}
        title="Delete Netflix?"
        description="You can't undo this."
        footer={<Button onClick={close}>Cancel</Button>}
      >
        <p>Body</p>
      </Modal>
    </>
  );
}

describe("Modal", () => {
  test("opens as a dialog labelled by its title and description", () => {
    render(<ModalHarness />);
    expect(screen.queryByText("Body")).not.toBeInTheDocument();

    userEvent.click(screen.getByRole("button", { name: "Open" }));

    const dialog = screen.getByRole("dialog", { name: "Delete Netflix?" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAccessibleDescription("You can't undo this.");
    expect(screen.getByText("Body")).toBeInTheDocument();
  });

  test.each([
    ["the close button", () => userEvent.click(screen.getByRole("button", { name: "Close" }))],
    ["a footer button", () => userEvent.click(screen.getByRole("button", { name: "Cancel" }))],
    // Escape makes the browser fire "cancel" on the dialog.
    ["Escape", () => fireEvent(screen.getByRole("dialog"), new Event("cancel"))],
    ["a backdrop click", () => userEvent.click(screen.getByRole("dialog"))],
  ])("closes via %s", (_, close) => {
    const onClose = vi.fn();
    render(<ModalHarness onClose={onClose} />);
    userEvent.click(screen.getByRole("button", { name: "Open" }));

    close();

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("ignores clicks inside the content", () => {
    const onClose = vi.fn();
    render(<ModalHarness onClose={onClose} />);
    userEvent.click(screen.getByRole("button", { name: "Open" }));

    userEvent.click(screen.getByText("Body"));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

function ToastButton({ message, tone }) {
  const toast = useToast();
  return <Button onClick={() => toast(message, tone)}>Notify</Button>;
}

describe("Toasts", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("are announced in a polite live region and can be dismissed", () => {
    render(
      <ToastProvider>
        <ToastButton message="Subscription added" />
      </ToastProvider>,
    );
    const region = screen.getByRole("status", { name: "Notifications" });
    expect(region).toHaveAttribute("aria-live", "polite");

    userEvent.click(screen.getByRole("button", { name: "Notify" }));
    expect(region).toHaveTextContent("Subscription added");

    userEvent.click(screen.getByRole("button", { name: "Dismiss notification" }));
    expect(region).not.toHaveTextContent("Subscription added");
  });

  test("disappear after 5 seconds, but not while hovered", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <ToastButton message="Saved" />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Notify" }));
    const toast = screen.getByText("Saved").closest("li");

    fireEvent.mouseEnter(toast);
    act(() => vi.advanceTimersByTime(10000));
    expect(screen.getByText("Saved")).toBeInTheDocument();

    fireEvent.mouseLeave(toast);
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.getByText("Saved")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Saved")).not.toBeInTheDocument();
  });

  test("useToast outside the provider fails loudly", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ToastButton message="x" />)).toThrow(/inside <ToastProvider>/);
    console.error.mockRestore();
  });
});
