import { useEffect, useId, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "./cn";

// A menu button (WAI-ARIA "menu button" pattern) for a short list of actions.
//
// Keyboard: Enter, Space or ↓ opens it on the first item, ↑ on the last; ↑/↓ move, Home/End
// jump, Escape closes it and returns focus to the button, Tab closes it and moves on.
// Choosing an item returns focus to the button first, so a dialog the item opens can hand
// focus back to it when it closes.
//
// items: [{ label, icon?, onSelect, danger? }]. `id` goes on the button.
export default function Menu({ id, label, items, align = "right" }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const itemRefs = useRef([]);
  const focusOnOpen = useRef(0);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    itemRefs.current[focusOnOpen.current]?.focus();
    const onPointerDown = (e) => {
      if (!wrapperRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const openAt = (index) => {
    focusOnOpen.current = index;
    setOpen(true);
  };

  const closeAndRefocus = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onButtonKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openAt(0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      openAt(items.length - 1);
    }
  };

  const onMenuKeyDown = (e) => {
    const count = items.length;
    const current = itemRefs.current.indexOf(document.activeElement);
    const focusAt = (i) => itemRefs.current[(i + count) % count]?.focus();
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        focusAt(current + 1);
        break;
      case "ArrowUp":
        e.preventDefault();
        focusAt(current - 1);
        break;
      case "Home":
        e.preventDefault();
        focusAt(0);
        break;
      case "End":
        e.preventDefault();
        focusAt(count - 1);
        break;
      case "Escape":
        e.preventDefault();
        closeAndRefocus();
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
    }
  };

  return (
    <div ref={wrapperRef} className="relative inline-block">
      <button
        ref={buttonRef}
        id={id}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? setOpen(false) : openAt(0))}
        onKeyDown={onButtonKeyDown}
        className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-fg-muted transition-colors duration-150 hover:bg-subtle hover:text-fg aria-expanded:bg-subtle aria-expanded:text-fg"
      >
        <MoreHorizontal className="size-5" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-labelledby={id}
          onKeyDown={onMenuKeyDown}
          className={cn(
            "absolute top-full z-40 mt-1 w-52 rounded-xl border border-line bg-surface p-1 shadow-overlay",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {items.map(({ label: itemLabel, icon: Icon, onSelect, danger }, i) => (
            <button
              key={itemLabel}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                closeAndRefocus();
                onSelect();
              }}
              className={cn(
                "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                danger
                  ? "text-danger-soft-fg hover:bg-danger-soft focus:bg-danger-soft"
                  : "text-fg hover:bg-subtle focus:bg-subtle",
              )}
            >
              {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
              {itemLabel}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
