import { cn } from "./cn";

// Decorative hues only: the status colours (green, amber, red) would suggest "fine",
// "warning" or "error" for what is just a name. Each pair passes AA in both themes.
const TINTS = [
  "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200",
  "bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200",
  "bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-200",
  "bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
  "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
];

// Same name → same colour every time, so a service is recognisable at a glance.
const tintFor = (name) => {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) | 0;
  return TINTS[Math.abs(hash) % TINTS.length];
};

const initialOf = (name) => {
  const letter = name.trim().match(/\p{L}|\p{N}/u);
  return letter ? letter[0].toUpperCase() : "?";
};

// Initial-letter avatar for a service. Decorative: the name is always shown next to it.
export default function Avatar({ name = "", size = "md", className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg font-semibold",
        size === "sm" ? "size-8 text-sm" : "size-10 text-base",
        tintFor(name),
        className,
      )}
    >
      {initialOf(name)}
    </span>
  );
}
