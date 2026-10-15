import { cn } from "./cn";

// Placeholder block shown while content loads. Hidden from screen readers: pair a set of
// skeletons with one role="status" message (e.g. "Loading subscriptions…").
export default function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn("rounded-md bg-subtle motion-safe:animate-pulse", className)}
    />
  );
}
