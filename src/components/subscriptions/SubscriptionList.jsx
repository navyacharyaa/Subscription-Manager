import { useState } from "react";
import { SearchX } from "lucide-react";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import ListControls from "../ListControls";
import Button from "../ui/Button";
import Pagination from "../ui/Pagination";
import Skeleton from "../ui/Skeleton";
import SubscriptionCard from "./SubscriptionCard";
import SubscriptionTable from "./SubscriptionTable";

const PAGE_SIZE = 10;

function ListSkeleton() {
  return (
    <div className="rounded-xl border border-line bg-surface shadow-card">
      <p role="status" className="sr-only">
        Loading subscriptions…
      </p>
      <div aria-hidden="true" className="divide-y divide-line">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Skeleton className="size-8 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

// The filtered, sorted list with its controls, as a table on wider screens and cards on
// narrow ones (only one is rendered, so nothing is duplicated for screen readers), paged.
//
// `subs` is the full list (for counts); `visibleSubs` the filtered and sorted one.
// `loadFailed` hides the empty state while the error banner is showing.
// `filterKey` changes whenever filters, search or sort change, which sends you back to page 1.
export default function SubscriptionList({
  loading,
  loadFailed,
  subs,
  visibleSubs,
  controls,
  sortBy,
  onSort,
  isFiltered,
  onClearFilters,
  filterKey,
  actions,
}) {
  const wide = useMediaQuery("(min-width: 768px)");
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  // A new filter starts at page 1. Reset the stored page (React's "adjust state when a prop
  // changes" pattern), not just the displayed one, or switching back to an earlier filter
  // would bring its old page back.
  if (paging.key !== filterKey) setPaging({ key: filterKey, page: 1 });
  const pageCount = Math.max(1, Math.ceil(visibleSubs.length / PAGE_SIZE));
  // A shrinking list never leaves you past the last page.
  const page = paging.key === filterKey ? Math.min(paging.page, pageCount) : 1;
  const setPage = (p) => setPaging({ key: filterKey, page: p });

  if (loading) return <ListSkeleton />;
  if (subs.length === 0) {
    // After a failed load the error banner explains things; "no subscriptions" would mislead.
    if (loadFailed) return null;
    return (
      <p className="rounded-xl border border-dashed border-line-strong px-6 py-8 text-center text-sm text-fg-muted">
        No subscriptions yet. Use Add subscription to add your first one.
      </p>
    );
  }

  const first = (page - 1) * PAGE_SIZE;
  const pageSubs = visibleSubs.slice(first, first + PAGE_SIZE);
  const range =
    visibleSubs.length === 0
      ? ""
      : `Showing ${first + 1}–${first + pageSubs.length} of ${visibleSubs.length}`;

  return (
    <div className="space-y-4">
      <ListControls {...controls} sortBy={sortBy} onSort={onSort} />

      <div className="flex min-h-5 flex-wrap items-center justify-between gap-2 text-sm text-fg-muted">
        <p role="status">
          {isFiltered && `Showing ${visibleSubs.length} of ${subs.length} subscriptions`}
        </p>
        {isFiltered && visibleSubs.length > 0 && (
          <button
            type="button"
            onClick={onClearFilters}
            className="cursor-pointer font-medium text-primary-soft-fg hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {visibleSubs.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-line-strong px-6 py-10 text-center">
          <SearchX className="size-8 text-fg-subtle" aria-hidden="true" />
          <p className="mt-3 font-medium text-fg">No subscriptions match.</p>
          <p className="mt-1 text-sm text-fg-muted">Try a different search or filter.</p>
          <Button onClick={onClearFilters} className="mt-4">
            Clear filters
          </Button>
        </div>
      ) : wide ? (
        <SubscriptionTable subs={pageSubs} sortBy={sortBy} onSort={onSort} actions={actions} />
      ) : (
        <div className="grid gap-3">
          {pageSubs.map((s) => (
            <SubscriptionCard key={s.id} subscription={s} actions={actions} />
          ))}
        </div>
      )}

      {pageCount > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-fg-muted">{range}</p>
          <Pagination page={page} pageCount={pageCount} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
