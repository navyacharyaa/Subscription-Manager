import { lazy, Suspense, useState } from "react";
import ChartErrorBoundary from "./components/ChartErrorBoundary";
import ErrorBanner from "./components/ErrorBanner";
import ListControls from "./components/ListControls";
import SubscriptionCard from "./components/SubscriptionCard";
import SubscriptionForm from "./components/SubscriptionForm";
import UpcomingRenewals from "./components/UpcomingRenewals";
import { useRenewalReminders } from "./hooks/useRenewalReminders";
import { useSubscriptions } from "./hooks/useSubscriptions";
import {
  ALL_TYPES,
  formatPrice,
  groupSpendByType,
  matchesSearch,
  sortSubscriptions,
  sumMonthlyCosts,
  typeKey,
} from "./utils";

// recharts is most of the bundle, so the chart is loaded on demand.
const SpendChart = lazy(() => import("./components/SpendChart"));

export default function App() {
  const { subs, loading, error, refresh, add, update, remove } = useSubscriptions();
  const reminders = useRenewalReminders(subs, !loading);
  const [filter, setFilter] = useState(ALL_TYPES);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("renewal");

  // One entry per type; drives the chart, the filter options and the type suggestions.
  const typeGroups = groupSpendByType(subs);

  // Fall back to "All" if the selected type no longer exists (e.g. its last subscription was deleted).
  const activeFilter = typeGroups.some((t) => t.key === filter) ? filter : ALL_TYPES;

  const visibleSubs = sortSubscriptions(
    subs.filter(
      (s) =>
        (activeFilter === ALL_TYPES || typeKey(s.type) === activeFilter) &&
        matchesSearch(s, search),
    ),
    sortBy,
  );
  const typeSuggestions = typeGroups.filter((t) => t.key).map((t) => t.name);
  const monthlyTotal = sumMonthlyCosts(subs);

  const isFiltered = activeFilter !== ALL_TYPES || search.trim() !== "";

  const clearFilters = () => {
    setFilter(ALL_TYPES);
    setSearch("");
  };

  let content;
  if (loading) {
    content = (
      <p role="status" className="mt-8 text-center">
        Loading subscriptions…
      </p>
    );
  } else if (subs.length === 0) {
    content = !error && (
      <p className="mt-8 text-center text-slate-300">
        No subscriptions yet. Add your first one above.
      </p>
    );
  } else {
    content = (
      <>
        <div className="mt-8 flex justify-center">
          <ChartErrorBoundary>
            <Suspense fallback={<div className="aspect-square w-full max-w-[400px]" />}>
              <SpendChart data={typeGroups} />
            </Suspense>
          </ChartErrorBoundary>
        </div>

        <ListControls
          search={search}
          onSearch={setSearch}
          typeFilter={{
            groups: typeGroups,
            total: subs.length,
            value: activeFilter,
            onChange: setFilter,
          }}
          sortBy={sortBy}
          onSort={setSortBy}
        />

        <p role="status" className="mt-3 text-center text-sm text-slate-300">
          {isFiltered && `Showing ${visibleSubs.length} of ${subs.length} subscriptions`}
        </p>

        {visibleSubs.length === 0 ? (
          <p className="mt-4 text-center text-slate-300">
            No subscriptions match.{" "}
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer text-sky-400 underline hover:text-sky-300"
            >
              Clear filters
            </button>
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
            {visibleSubs.map((s) => (
              <SubscriptionCard
                key={s.id}
                subscription={s}
                onUpdate={update}
                onDelete={remove}
                typeSuggestions={typeSuggestions}
              />
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-5 text-white">
      <h1 className="text-center text-3xl font-bold text-sky-400">
        <span aria-hidden="true">🚀 </span>Subscription Manager
      </h1>

      <p className="mt-3 text-center text-xl font-semibold">{formatPrice(monthlyTotal)} / month</p>
      <p className="text-center text-sm text-slate-300">
        {formatPrice(monthlyTotal * 12)} / year · yearly plans counted as a twelfth per month
      </p>

      <div className="mt-5">
        <ErrorBanner message={error} onRetry={refresh} />
      </div>

      {!loading && subs.length > 0 && <UpcomingRenewals subs={subs} reminders={reminders} />}

      <div className="mt-6">
        <SubscriptionForm onSubmit={add} typeSuggestions={typeSuggestions} />
      </div>

      {content}
    </div>
  );
}
