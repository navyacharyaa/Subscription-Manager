import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "./cn";

// A dialog built on the native <dialog> element: the browser traps focus inside it, makes the
// page behind it inert, closes it on Escape and returns focus to whatever opened it.
//
// Controlled: render with `open` and close via `onClose` (called for Escape, the close button
// and backdrop clicks). Put the main action in `footer`.
export default function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  size = "md",
  children,
}) {
  const ref = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Escape fires "cancel"; keep the dialog open until the parent says otherwise.
  const handleCancel = (e) => {
    e.preventDefault();
    onClose();
  };

  // A click whose target is the <dialog> itself landed on the backdrop, not the content.
  const handleClick = (e) => {
    if (e.target === ref.current) onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={handleCancel}
      onClick={handleClick}
      className={cn(
        "m-auto w-[calc(100%-2rem)] rounded-2xl border border-line bg-surface p-0 text-fg shadow-overlay",
        size === "sm" ? "max-w-sm" : size === "lg" ? "max-w-2xl" : "max-w-lg",
      )}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-4rem)] flex-col">
          <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
            <div>
              <h2 id={titleId} className="text-lg font-semibold text-fg">
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="mt-1 text-sm text-fg-muted">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mt-1 -mr-2 cursor-pointer rounded-lg p-1.5 text-fg-muted transition-colors hover:bg-subtle hover:text-fg"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="overflow-y-auto px-6 pb-5">{children}</div>
          {footer && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-subtle/50 px-6 py-4">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
