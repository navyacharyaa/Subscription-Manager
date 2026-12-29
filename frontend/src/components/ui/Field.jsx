import { cn } from "./cn";

const control =
  "h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-fg shadow-card transition-colors duration-150 placeholder:text-fg-subtle hover:border-fg-subtle focus-visible:border-primary aria-invalid:border-danger aria-invalid:ring-1 aria-invalid:ring-danger aria-invalid:focus-visible:outline-danger disabled:cursor-not-allowed disabled:bg-subtle disabled:text-fg-muted";

export function Input({ className, ...props }) {
  return <input className={cn(control, className)} {...props} />;
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cn(control, "cursor-pointer pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function Label({ className, ...props }) {
  return <label className={cn("block text-sm font-medium text-fg", className)} {...props} />;
}

// Error text for a field. Give it the id the field's aria-describedby points at.
export function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-danger-soft-fg">
      {children}
    </p>
  );
}

// Label + control + error, stacked with consistent spacing.
export function Field({ label, htmlFor, error, errorId, hint, className, children }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-fg-subtle">{hint}</p>}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
