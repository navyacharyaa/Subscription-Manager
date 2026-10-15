import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "../ui/cn";

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

// Segmented light / dark / system control. `preference` and `onChange` come from useTheme.
export default function ThemeSwitch({ preference, onChange }) {
  return (
    <div role="group" aria-label="Theme" className="flex gap-1 rounded-lg bg-subtle p-1">
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const selected = preference === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(value)}
            className={cn(
              "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors duration-150",
              selected
                ? "bg-surface text-fg shadow-card"
                : "text-fg-muted hover:bg-surface/60 hover:text-fg",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
