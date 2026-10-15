import { useEffect, useRef } from "react";
import { X } from "lucide-react";

// A panel that slides in from the left (mobile navigation). Like Modal, it's a native <dialog>:
// focus is trapped inside, the page behind is inert, Escape closes it and focus returns to the
// button that opened it. Controlled via `open` / `onClose`.
export default function Drawer({ open, onClose, label, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 h-dvh max-h-dvh w-72 max-w-[85vw] border-r border-line bg-surface p-0 text-fg shadow-overlay"
    >
      {open && (
        <div className="flex h-full flex-col">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="absolute top-4 right-3 cursor-pointer rounded-lg p-1.5 text-fg-muted transition-colors hover:bg-subtle hover:text-fg"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}
