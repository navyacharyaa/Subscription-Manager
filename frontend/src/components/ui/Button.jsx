import { cn } from "./cn";

const base =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 aria-busy:cursor-wait";

const variants = {
  primary: "bg-primary text-on-primary shadow-card hover:bg-primary-hover",
  secondary: "border border-line-strong bg-surface text-fg shadow-card hover:bg-subtle",
  ghost: "text-fg-muted hover:bg-subtle hover:text-fg",
  danger: "bg-danger text-on-danger shadow-card hover:bg-danger-hover",
};

const sizes = {
  sm: "h-8 px-3 text-sm [&_svg]:size-4",
  md: "h-10 px-4 text-sm [&_svg]:size-4",
  icon: "size-9 [&_svg]:size-5",
};

// variant: primary (one per view), secondary (default), ghost, danger.
// Icon-only buttons (size="icon") need an aria-label.
export default function Button({
  variant = "secondary",
  size = "md",
  type = "button",
  className,
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    />
  );
}
