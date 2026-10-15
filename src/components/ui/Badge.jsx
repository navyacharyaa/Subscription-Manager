import { cn } from "./cn";

const tones = {
  neutral: { badge: "bg-subtle text-fg-muted", dot: "bg-fg-subtle" },
  primary: { badge: "bg-primary-soft text-primary-soft-fg", dot: "bg-primary" },
  success: { badge: "bg-success-soft text-success-soft-fg", dot: "bg-success" },
  warning: { badge: "bg-warning-soft text-warning-soft-fg", dot: "bg-warning" },
  danger: { badge: "bg-danger-soft text-danger-soft-fg", dot: "bg-danger" },
};

// Small pill for statuses and labels. The dot repeats the colour for scanning; the text
// always carries the meaning, so colour is never the only signal.
export default function Badge({ tone = "neutral", dot = true, className, children }) {
  const t = tones[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        t.badge,
        className,
      )}
    >
      {dot && <span aria-hidden="true" className={cn("size-1.5 rounded-full", t.dot)} />}
      {children}
    </span>
  );
}
