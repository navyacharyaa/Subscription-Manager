import { lazy, Suspense, useState } from "react";
import BudgetMeter from "./components/BudgetMeter";
import ChartErrorBoundary from "./components/ChartErrorBoundary";
import DataTools from "./components/DataTools";
import ErrorBanner from "./components/ErrorBanner";
import ListControls from "./components/ListControls";
import SubscriptionCard from "./components/SubscriptionCard";
import SubscriptionForm from "./components/SubscriptionForm";
import UpcomingRenewals from "./components/UpcomingRenewals";
import { useBudget } from "./hooks/useBudget";
import { useRenewalReminders } from "./hooks/useRenewalReminders";
import { useSubscriptions } from "./hooks/useSubscriptions";
import {
  ALL_STATUSES,
  ALL_TYPES,
  STATUSES,
  formatPrice,
  groupSpendByType,
  isActive,
  matchesSearch,
  sortSubscriptions,
  statusOf,
  sumMonthlyCosts,
  typeKey,
} from "./utils";

// recharts is most of the bundle, so the chart is loaded on demand.
const SpendChart = lazy(() => import("./components/SpendChart"));

export default function App() {
  const { subs, loading, error, refresh, add, update, remove, importMany } = useSubscriptions();
  const { budget, setBudget } = useBudget();
  const reminders = useRenewalReminders(subs, !loading);
  const [filter, setFilter] = useState(ALL_TYPES);
  const [statusFilter, setStatusFilter] = useState(ALL_STATUSES);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("renewal");

  // One entry per type, across all subscriptions: drives the type filter and suggestions.
  const typeGroups = groupSpendByType(subs);

  // Only active subscriptions cost anything, so they alone count towards spend and the chart.
  const activeSubs = subs.filter(isActive);
  const inactiveSubs = subs.filter((s) => !isActive(s));
  const chartData = groupSpendByType(activeSubs);
  const monthlyTotal = sumMonthlyCosts(activeSubs);
  const monthlySavings = sumMonthlyCosts(inactiveSubs);

  const statusCounts = Object.fromEntries(
    STATUSES.map((st) => [st.value, subs.filter((s) => statusOf(s) === st.value).length]),
  );

  // Fall back to "All" if the selected type no longer exists (e.g. its last subscription was deleted).
  const activeFilter = typeGroups.some((t) => t.key === filter) ? filter : ALL_TYPES;

  const visibleSubs = sortSubscriptions(
    subs.filter(
      (s) =>
        (activeFilter === ALL_TYPES || typeKey(s.type) === activeFilter) &&
        (statusFilter === ALL_STATUSES || statusOf(s) === statusFilter) &&
        matchesSearch(s, search),
    ),
    sortBy,
  );
  const typeSuggestions = typeGroups.filter((t) => t.key).map((t) => t.name);

  const isFiltered =
    activeFilter !== ALL_TYPES || statusFilter !== ALL_STATUSES || search.trim() !== "";

  const clearFilters = () => {
    setFilter(ALL_TYPES);
    setStatusFilter(ALL_STATUSES);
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
        {chartData.length > 0 && (
          <div className="mt-8 flex justify-center">
            <ChartErrorBoundary>
              <Suspense fallback={<div className="aspect-square w-full max-w-[400px]" />}>
                <SpendChart data={chartData} />
              </Suspense>
            </ChartErrorBoundary>
          </div>
        )}

        <ListControls
          search={search}
          onSearch={setSearch}
          typeFilter={{
            groups: typeGroups,
            total: subs.length,
            value: activeFilter,
            onChange: setFilter,
          }}
          statusFilter={{
            value: statusFilter,
            onChange: setStatusFilter,
            counts: statusCounts,
            total: subs.length,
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
      {!loading && (
        <BudgetMeter monthlyTotal={monthlyTotal} budget={budget} onSetBudget={setBudget} />
      )}
      {inactiveSubs.length > 0 && (
        <p className="mt-1 text-center text-sm text-green-300">
          Saving {formatPrice(monthlySavings)} / month with {inactiveSubs.length} paused or
          cancelled
        </p>
      )}

      <div className="mt-5">
        <ErrorBanner message={error} onRetry={refresh} />
      </div>

      {!loading && subs.length > 0 && <UpcomingRenewals subs={subs} reminders={reminders} />}

      <div className="mt-6">
        <SubscriptionForm onSubmit={add} typeSuggestions={typeSuggestions} />
      </div>

      {!loading && <DataTools subs={subs} onImport={importMany} />}

      {content}
    </div>
  );
}
