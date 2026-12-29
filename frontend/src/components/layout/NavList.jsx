import { cn } from "../ui/cn";
import { NAV_ITEMS } from "./nav";

// The section links, shared by the desktop sidebar and the mobile drawer. `active` is the id of
// the section in view; `onNavigate` lets the drawer close itself after a link is followed.
export default function NavList({ active, onNavigate }) {
  return (
    <nav aria-label="Main">
      <ul className="space-y-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const current = id === active;
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                onClick={onNavigate}
                aria-current={current ? "location" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150",
                  current
                    ? "bg-primary-soft text-primary-soft-fg"
                    : "text-fg-muted hover:bg-subtle hover:text-fg",
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                {label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
