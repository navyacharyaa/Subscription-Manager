import { useState } from "react";
import { flushSync } from "react-dom";
import DataTools from "./components/DataTools";
import ErrorBanner from "./components/ErrorBanner";
import AppShell from "./components/layout/AppShell";
import Overview from "./components/overview/Overview";
import DeleteSubscriptionModal from "./components/subscriptions/DeleteSubscriptionModal";
import EditSubscriptionModal from "./components/subscriptions/EditSubscriptionModal";
import SubscriptionList from "./components/subscriptions/SubscriptionList";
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
  groupSpendByType,
  isActive,
  matchesSearch,
  sortSubscriptions,
  statusOf,
  sumMonthlyCosts,
  toFormValues,
  toPayload,
  typeKey,
  upcomingRenewals,
} from "./utils";

export default function App() {
  const { subs, loading, error, refresh, add, update, remove, importMany } = useSubscriptions();
  const { budget, setBudget } = useBudget();
  const reminders = useRenewalReminders(subs, !loading);
  const [filter, setFilter] = useState(ALL_TYPES);
  const [statusFilter, setStatusFilter] = useState(ALL_STATUSES);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("renewal");
  // Which subscription's edit or delete dialog is open (UI state only).
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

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

  // Same request the cards used to make: every current value, with the new status.
  const changeStatus = (sub, status) => update(sub.id, { ...toPayload(toFormValues(sub)), status });

  const confirmDelete = async (id) => {
    const result = await remove(id);
    // Close the dialog now, then move focus: the deleted row's actions button is gone, so the
    // dialog can't hand focus back to it.
    flushSync(() => setDeleting(null));
    if (result.ok) document.getElementById("subscriptions-heading")?.focus();
    return result;
  };

  const listActions = { onEdit: setEditing, onDelete: setDeleting, onStatus: changeStatus };

  const clearFilters = () => {
    setFilter(ALL_TYPES);
    setStatusFilter(ALL_STATUSES);
    setSearch("");
  };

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

        <Overview
          loading={loading}
          subs={subs}
          monthlyTotal={monthlyTotal}
          monthlySavings={monthlySavings}
          statusCounts={statusCounts}
          upcoming={upcoming}
          chartData={chartData}
          budget={budget}
          onSetBudget={setBudget}
          onAdd={goToAddForm}
        />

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
          <h2 id="subscriptions-heading" tabIndex={-1} className={`${sectionHeading} outline-none`}>
            Subscriptions
          </h2>
          <div
            id="add-subscription"
            className="mt-4 scroll-mt-24 rounded-xl border border-line bg-surface p-5 shadow-card"
          >
            <h3 className="text-base font-semibold text-fg">Add a subscription</h3>
            <SubscriptionForm onSubmit={add} typeSuggestions={typeSuggestions} />
          </div>
          <div className="mt-6">
            <SubscriptionList
              loading={loading}
              subs={subs}
              loadFailed={Boolean(error)}
              visibleSubs={visibleSubs}
              controls={{
                typeFilter: {
                  groups: typeGroups,
                  total: subs.length,
                  value: activeFilter,
                  onChange: setFilter,
                },
                statusFilter: {
                  value: statusFilter,
                  onChange: setStatusFilter,
                  counts: statusCounts,
                  total: subs.length,
                },
              }}
              sortBy={sortBy}
              onSort={setSortBy}
              isFiltered={isFiltered}
              onClearFilters={clearFilters}
              filterKey={[activeFilter, statusFilter, search.trim(), sortBy].join("|")}
              actions={listActions}
            />
          </div>
        </section>

        <section id="data" aria-labelledby="data-heading" className="scroll-mt-24">
          <h2 id="data-heading" className={sectionHeading}>
            Import and export
          </h2>
          {!loading && <DataTools subs={subs} onImport={importMany} />}
        </section>
      </div>

      <EditSubscriptionModal
        subscription={editing}
        onSave={update}
        onClose={() => setEditing(null)}
        typeSuggestions={typeSuggestions}
      />
      <DeleteSubscriptionModal
        subscription={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </AppShell>
  );
}
