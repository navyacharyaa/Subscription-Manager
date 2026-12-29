import { useState } from "react";
import { useActiveSection } from "../../hooks/useActiveSection";
import { useTheme } from "../../hooks/useTheme";
import Drawer from "../ui/Drawer";
import { NAV_IDS } from "./nav";
import SidebarContent from "./SidebarContent";
import TopBar from "./TopBar";

// Page frame: skip link, sidebar (desktop) or drawer (below lg), sticky top bar, and <main>.
export default function AppShell({ search, onSearch, upcoming, onAdd, children }) {
  const theme = useTheme();
  const active = useActiveSection(NAV_IDS);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas text-fg">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 font-medium text-on-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-surface lg:block">
        <SidebarContent active={active} theme={theme} />
      </aside>

      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} label="Menu">
        <SidebarContent active={active} theme={theme} onNavigate={() => setMenuOpen(false)} />
      </Drawer>

      <div className="lg:pl-64">
        <TopBar
          search={search}
          onSearch={onSearch}
          upcoming={upcoming}
          onAdd={onAdd}
          onOpenMenu={() => setMenuOpen(true)}
          menuOpen={menuOpen}
        />
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto max-w-6xl px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
