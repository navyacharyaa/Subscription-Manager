import { ArrowDownUp, CalendarClock, LayoutDashboard, Layers } from "lucide-react";

// Sections of the single page that the sidebar links to (no router: these are in-page anchors).
export const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "renewals", label: "Upcoming renewals", icon: CalendarClock },
  { id: "subscriptions", label: "Subscriptions", icon: Layers },
  { id: "data", label: "Import and export", icon: ArrowDownUp },
];

export const NAV_IDS = NAV_ITEMS.map((item) => item.id);
