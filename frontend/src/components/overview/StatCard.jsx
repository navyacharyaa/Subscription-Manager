import { cn } from "../ui/cn";

const ICON_TONES = {
  primary: "bg-primary-soft text-primary-soft-fg",
  success: "bg-success-soft text-success-soft-fg",
  warning: "bg-warning-soft text-warning-soft-fg",
  danger: "bg-danger-soft text-danger-soft-fg",
  neutral: "bg-subtle text-fg-muted",
};

// One headline number. A labelled group, so screen readers announce "Monthly spend, ₹749.00…".
export default function StatCard({ label, icon: Icon, value, suffix, detail, tone = "neutral" }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="rounded-xl border border-line bg-surface p-5 shadow-card"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-fg-muted">{label}</p>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            ICON_TONES[tone],
          )}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-fg tabular-nums">
        {value}
        {suffix && (
          <>
            {" "}
            <span className="text-sm font-medium text-fg-muted">{suffix}</span>
          </>
        )}
      </p>
      {detail && <p className="mt-1 text-sm text-fg-muted">{detail}</p>}
    </div>
  );
}
