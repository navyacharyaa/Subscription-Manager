import { Repeat } from "lucide-react";
import NavList from "./NavList";
import ThemeSwitch from "./ThemeSwitch";

// Brand, navigation and theme switch: the inside of both the desktop sidebar and mobile drawer.
export default function SidebarContent({ active, onNavigate, theme }) {
  return (
    <div className="flex h-full flex-col gap-6 px-4 py-5">
      <div className="flex items-center gap-2.5 px-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-on-primary">
          <Repeat className="size-4" aria-hidden="true" />
        </span>
        <span className="text-[15px] font-semibold tracking-tight text-fg">
          Subscription Manager
        </span>
      </div>

      <NavList active={active} onNavigate={onNavigate} />

      <div className="mt-auto space-y-2">
        <p className="px-2 text-xs font-medium text-fg-subtle">Theme</p>
        <ThemeSwitch preference={theme.preference} onChange={theme.setPreference} />
      </div>
    </div>
  );
}
