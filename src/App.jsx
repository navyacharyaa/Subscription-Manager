import { useState } from "react";
import { flushSync } from "react-dom";
import AuthPage from "./components/auth/AuthPage";
import DataTools from "./components/DataTools";
import ErrorBanner from "./components/ErrorBanner";
import AppShell from "./components/layout/AppShell";
import Overview from "./components/overview/Overview";
import AddSubscriptionModal from "./components/subscriptions/AddSubscriptionModal";
import DeleteSubscriptionModal from "./components/subscriptions/DeleteSubscriptionModal";
import EditSubscriptionModal from "./components/subscriptions/EditSubscriptionModal";
import SubscriptionList from "./components/subscriptions/SubscriptionList";
import UpcomingRenewals from "./components/UpcomingRenewals";
import { ToastProvider } from "./components/ui/Toast";
import { useToast } from "./components/ui/useToast";
import { useBudget } from "./hooks/useBudget";
import { useRenewalReminders } from "./hooks/useRenewalReminders";
import { useSession } from "./hooks/useSession";
import { useSubscriptions } from "./hooks/useSubscriptions";
import {
  ALL_STATUSES,
  ALL_TYPES,
  STATUSES,
  UPCOMING_DAYS,
  groupSpendByType,
  isActive,
  keepBillingDay,
  matchesSearch,
  sortSubscriptions,
  statusOf,
  sumMonthlyCosts,
  toFormValues,
  toPayload,
  typeKey,
  upcomingRenewals,
} from "./utils";

// Wording for the toast after a status change.
const STATUS_CHANGE_WORDS = {
  PAUSED: "paused",
  CANCELLED: "marked as cancelled",
};

function SubscriptionManager({ userId }) {
  const { subs, loading, error, refresh, add, update, remove, importMany } = useSubscriptions();
  const toast = useToast();
  const { budget, setBudget } = useBudget(userId);
  const reminders = useRenewalReminders(subs, !loading);
  const [filter, setFilter] = useState(ALL_TYPES);
  const [statusFilter, setStatusFilter] = useState(ALL_STATUSES);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("renewal");
  // Which dialog is open (UI state only).
  const [adding, setAdding] = useState(false);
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

  const openAdd = () => setAdding(true);

  // The data actions, plus a toast when they succeed. Failures already show in the error
  // banner, and inside a dialog when one is open.
  const addSubscription = async (data) => {
    const result = await add(data);
    if (result.ok) toast(`${data.name} added`);
    return result;
  };

  const saveSubscription = async (sub, data) => {
    const result = await update(sub.id, keepBillingDay(sub, data));
    if (result.ok) toast(`${data.name} saved`);
    return result;
  };

  // Sends every current value, with the new status.
  const changeStatus = async (sub, status) => {
    const payload = keepBillingDay(sub, toPayload(toFormValues(sub)));
    const result = await update(sub.id, { ...payload, status });
    if (result.ok) {
      const words =
        STATUS_CHANGE_WORDS[status] ?? (statusOf(sub) === "CANCELLED" ? "reactivated" : "resumed");
      toast(`${sub.name} ${words}`);
    }
    return result;
  };

  const confirmDelete = async (id) => {
    const name = deleting?.name;
    const result = await remove(id);
    // Close the dialog now, then move focus: the deleted row's actions button is gone, so the
    // dialog can't hand focus back to it.
    flushSync(() => setDeleting(null));
    if (result.ok) {
      document.getElementById("subscriptions-heading")?.focus();
      toast(`${name} deleted`);
    }
    return result;
  };

  const importSubscriptions = async (items) => {
    const result = await importMany(items);
    if (result.ok) {
      toast(`Imported ${items.length} subscription${items.length === 1 ? "" : "s"}`);
    }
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
    <AppShell search={search} onSearch={setSearch} upcoming={upcoming} onAdd={openAdd}>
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
          loadFailed={Boolean(error)}
          subs={subs}
          monthlyTotal={monthlyTotal}
          monthlySavings={monthlySavings}
          statusCounts={statusCounts}
          upcoming={upcoming}
          chartData={chartData}
          budget={budget}
          onSetBudget={setBudget}
          onAdd={openAdd}
        />

        {/* A plain scroll target: the panel inside is already a labelled region. */}
        <div id="renewals" className="scroll-mt-24">
          {!loading && subs.length > 0 ? (
            <UpcomingRenewals subs={subs} reminders={reminders} />
          ) : (
            <>
              <h2 className={sectionHeading}>Upcoming renewals</h2>
              <p className="mt-2 text-sm text-fg-muted">
                {loading
                  ? "Loading…"
                  : error
                    ? "Not available right now."
                    : "Add a subscription to see when it renews."}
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
          <div className="mt-4">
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
          {!loading && <DataTools subs={subs} onImport={importSubscriptions} />}
        </section>
      </div>

      <AddSubscriptionModal
        open={adding}
        onAdd={addSubscription}
        onClose={() => setAdding(false)}
        typeSuggestions={typeSuggestions}
      />
      <EditSubscriptionModal
        subscription={editing}
        onSave={saveSubscription}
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

// The toast provider lives here (not in main.jsx) so the app, including in tests, always has it.
// Keyed by user, so switching accounts starts fresh and never shows the previous user's data.
export default function App() {
  const session = useSession();
  if (!session) return <AuthPage />;
  return (
    <ToastProvider key={session.user.id}>
      <SubscriptionManager userId={session.user.id} />
    </ToastProvider>
  );
}
