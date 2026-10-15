import { lazy, Suspense, useState } from "react";
import BudgetMeter from "./components/BudgetMeter";
import ChartErrorBoundary from "./components/ChartErrorBoundary";
import DataTools from "./components/DataTools";
import ErrorBanner from "./components/ErrorBanner";
import AppShell from "./components/layout/AppShell";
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
  UPCOMING_DAYS,
  formatPrice,
  groupSpendByType,
  isActive,
  matchesSearch,
  sortSubscriptions,
  statusOf,
  sumMonthlyCosts,
  typeKey,
  upcomingRenewals,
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

  // For the notifications bell in the top bar.
  const upcoming = upcomingRenewals(subs, UPCOMING_DAYS);

  // Until adding moves into a dialog, the top bar's Add button takes you to the form.
  const goToAddForm = () => {
    document.getElementById("add-subscription")?.scrollIntoView({ block: "start" });
    document.getElementById("sub-name")?.focus({ preventScroll: true });
  };

  const clearFilters = () => {
    setFilter(ALL_TYPES);
    setStatusFilter(ALL_STATUSES);
    setSearch("");
  };

  let content;
  if (loading) {
    content = (
      <p role="status" className="mt-6 text-center text-fg-muted">
        Loading subscriptions…
      </p>
    );
  } else if (subs.length === 0) {
    content = !error && (
      <p className="mt-6 text-center text-fg-muted">
        No subscriptions yet. Add your first one above.
      </p>
    );
  } else {
    content = (
      <>
        <ListControls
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

        <p role="status" className="mt-3 text-center text-sm text-fg-muted">
          {isFiltered && `Showing ${visibleSubs.length} of ${subs.length} subscriptions`}
        </p>

        {visibleSubs.length === 0 ? (
          <p className="mt-4 text-center text-fg-muted">
            No subscriptions match.{" "}
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer font-medium text-primary-soft-fg underline hover:text-primary"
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

  const sectionHeading = "text-lg font-semibold tracking-tight text-fg";

  return (
    <AppShell search={search} onSearch={setSearch} upcoming={upcoming} onAdd={goToAddForm}>
      <div className="space-y-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">Your subscriptions</h1>
          <p className="mt-1 text-sm text-fg-muted">
            What you pay for, what it costs, and what renews next.
          </p>
        </div>

        <ErrorBanner message={error} onRetry={refresh} />

        <section id="overview" aria-labelledby="overview-heading" className="scroll-mt-24">
          <h2 id="overview-heading" className={sectionHeading}>
            Overview
          </h2>
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
              <p className="text-sm font-medium text-fg-muted">Monthly spend</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-fg tabular-nums">
                {formatPrice(monthlyTotal)} / month
              </p>
              <p className="mt-1 text-sm text-fg-muted">
                {formatPrice(monthlyTotal * 12)} / year · yearly plans counted as a twelfth per
                month
              </p>
              {inactiveSubs.length > 0 && (
                <p className="mt-2 text-sm text-success-soft-fg">
                  Saving {formatPrice(monthlySavings)} / month with {inactiveSubs.length} paused or
                  cancelled
                </p>
              )}
              {!loading && (
                <BudgetMeter monthlyTotal={monthlyTotal} budget={budget} onSetBudget={setBudget} />
              )}
            </div>
            {!loading && chartData.length > 0 && (
              <div className="flex justify-center rounded-xl border border-line bg-surface p-5 shadow-card">
                <ChartErrorBoundary>
                  <Suspense fallback={<div className="aspect-square w-full max-w-[400px]" />}>
                    <SpendChart data={chartData} />
                  </Suspense>
                </ChartErrorBoundary>
              </div>
            )}
          </div>
        </section>

        {/* A plain scroll target: the panel inside is already a labelled region. */}
        <div id="renewals" className="scroll-mt-24">
          {!loading && subs.length > 0 ? (
            <UpcomingRenewals subs={subs} reminders={reminders} />
          ) : (
            <>
              <h2 className={sectionHeading}>Upcoming renewals</h2>
              <p className="mt-2 text-sm text-fg-muted">
                {loading ? "Loading…" : "Add a subscription to see when it renews."}
              </p>
            </>
          )}
        </div>

        <section
          id="subscriptions"
          aria-labelledby="subscriptions-heading"
          className="scroll-mt-24"
        >
          <h2 id="subscriptions-heading" className={sectionHeading}>
            Subscriptions
          </h2>
          <div
            id="add-subscription"
            className="mt-4 scroll-mt-24 rounded-xl border border-line bg-surface p-5 shadow-card"
          >
            <h3 className="text-base font-semibold text-fg">Add a subscription</h3>
            <SubscriptionForm onSubmit={add} typeSuggestions={typeSuggestions} />
          </div>
          {content}
        </section>

        <section id="data" aria-labelledby="data-heading" className="scroll-mt-24">
          <h2 id="data-heading" className={sectionHeading}>
            Import and export
          </h2>
          {!loading && <DataTools subs={subs} onImport={importMany} />}
        </section>
      </div>
    </AppShell>
  );
}
