import { useCallback, useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { cn } from "./cn";
import { ToastContext } from "./useToast";

const DURATION_MS = 5000;

const tones = {
  success: { icon: CircleCheck, iconClass: "text-success" },
  error: { icon: CircleAlert, iconClass: "text-danger" },
  info: { icon: Info, iconClass: "text-primary" },
};

function ToastItem({ toast, onDismiss }) {
  const { icon: Icon, iconClass } = tones[toast.tone];
  const timer = useRef(null);

  const start = useCallback(() => {
    timer.current = setTimeout(() => onDismiss(toast.id), DURATION_MS);
  }, [onDismiss, toast.id]);
  const stop = () => clearTimeout(timer.current);

  useEffect(() => {
    start();
    return () => clearTimeout(timer.current);
  }, [start]);

  return (
    // Hovering or focusing a toast pauses its timer, so it can be read and dismissed.
    <li
      onMouseEnter={stop}
      onMouseLeave={start}
      onFocus={stop}
      onBlur={start}
      className="pointer-events-auto flex w-full items-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-raised"
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", iconClass)} aria-hidden="true" />
      <p className="flex-1 text-sm text-fg">{toast.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="-m-1 cursor-pointer rounded-md p-1 text-fg-muted transition-colors hover:bg-subtle hover:text-fg"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </li>
  );
}

// Provides `useToast()` (see useToast.js) and renders the toasts. Wrap the app in it once.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => setToasts((all) => all.filter((t) => t.id !== id)), []);

  const show = useCallback((message, tone = "success") => {
    nextId.current += 1;
    const id = nextId.current;
    setToasts((all) => [...all, { id, message, tone }]);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* Always rendered, so screen readers announce toasts as they're added. */}
      <ol
        role="status"
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-96"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </ol>
    </ToastContext.Provider>
  );
}
