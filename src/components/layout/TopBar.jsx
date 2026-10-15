import { Menu, Plus, Search } from "lucide-react";
import Button from "../ui/Button";
import NotificationsMenu from "./NotificationsMenu";

// Sticky bar above the content: menu (below lg), search, notifications and the main action.
export default function TopBar({ search, onSearch, upcoming, onAdd, onOpenMenu, menuOpen }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur supports-[backdrop-filter]:bg-surface/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenMenu}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          className="lg:hidden"
        >
          <Menu aria-hidden="true" />
        </Button>

        <div role="search" className="relative max-w-md min-w-0 flex-1">
          <label htmlFor="sub-search" className="sr-only">
            Search
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-subtle"
            aria-hidden="true"
          />
          <input
            id="sub-search"
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search subscriptions"
            autoComplete="off"
            className="h-10 w-full rounded-lg border border-line bg-subtle pr-3 pl-9 text-sm text-fg transition-colors duration-150 placeholder:text-fg-subtle hover:border-line-strong focus-visible:border-primary focus-visible:bg-surface"
          />
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <NotificationsMenu upcoming={upcoming} />
          <Button variant="primary" onClick={onAdd} aria-label="Add subscription">
            <Plus aria-hidden="true" />
            <span className="hidden sm:inline">Add subscription</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
