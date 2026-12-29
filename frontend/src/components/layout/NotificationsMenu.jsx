import { useEffect, useId, useRef, useState } from "react";
import { Bell } from "lucide-react";
import Avatar from "../ui/Avatar";
import { cn } from "../ui/cn";
import { UPCOMING_DAYS, describeRenewal, formatPrice, isUrgent } from "../../utils";

// Bell button with the number of upcoming renewals; opens a short list of them.
// `upcoming` is the output of upcomingRenewals(): [{ sub, days }], soonest first.
export default function NotificationsMenu({ upcoming }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();
  const count = upcoming.length;

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (!wrapperRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={
          count > 0
            ? `Notifications, ${count} upcoming renewal${count === 1 ? "" : "s"}`
            : "Notifications"
        }
        className="relative flex size-9 cursor-pointer items-center justify-center rounded-lg text-fg-muted transition-colors duration-150 hover:bg-subtle hover:text-fg"
      >
        <Bell className="size-5" aria-hidden="true" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] leading-4 font-semibold text-on-danger"
          >
            {count}
          </span>
        )}
      </button>

      {open && (
        // Below sm, pinned to the viewport so it can't run off-screen; from sm, a dropdown.
        <div
          id={panelId}
          className="fixed inset-x-4 top-16 z-40 overflow-hidden rounded-xl border border-line bg-surface shadow-overlay sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-80"
        >
          <div className="border-b border-line px-4 py-3">
            <h2 className="text-sm font-semibold text-fg">Renewing soon</h2>
            <p className="text-xs text-fg-muted">Next {UPCOMING_DAYS} days</p>
          </div>
          {count === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-fg-muted">
              Nothing renews in the next {UPCOMING_DAYS} days.
            </p>
          ) : (
            <ul className="max-h-80 divide-y divide-line overflow-y-auto">
              {upcoming.map(({ sub, days }) => (
                <li key={sub.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar name={sub.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-fg">{sub.name}</p>
                    <p
                      className={cn(
                        "text-xs",
                        isUrgent(days) ? "font-medium text-danger-soft-fg" : "text-fg-muted",
                      )}
                    >
                      {describeRenewal(days)}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-fg tabular-nums">
                    {formatPrice(sub.price)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <a
            href="#renewals"
            onClick={() => setOpen(false)}
            className="block border-t border-line bg-subtle/60 px-4 py-2.5 text-center text-sm font-medium text-primary-soft-fg hover:bg-subtle"
          >
            View upcoming renewals
          </a>
        </div>
      )}
    </div>
  );
}
