import { createContext, useContext } from "react";

// Kept apart from Toast.jsx so that file only exports components (needed for fast refresh).
export const ToastContext = createContext(null);

// toast("Subscription added") or toast("Couldn't save", "error"). Tones: success, error, info.
export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast must be used inside <ToastProvider>");
  return show;
}
