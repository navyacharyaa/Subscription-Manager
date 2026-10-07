import { lazy, Suspense, useState } from "react";
import ChartErrorBoundary from "./components/ChartErrorBoundary";
import ErrorBanner from "./components/ErrorBanner";
import SubscriptionCard from "./components/SubscriptionCard";
import SubscriptionForm from "./components/SubscriptionForm";
import TypeFilter from "./components/TypeFilter";
import { useSubscriptions } from "./hooks/useSubscriptions";
import { ALL_TYPES, formatPrice, groupSpendByType, sumPrices, typeKey } from "./utils";

// recharts is most of the bundle, so the chart is loaded on demand.
const SpendChart = lazy(() => import("./components/SpendChart"));

export default function App() {
  const { subs, loading, error, refresh, add, remove } = useSubscriptions();
  const [filter, setFilter] = useState(ALL_TYPES);

  // One entry per type; drives the chart, the filter options and the type suggestions.
  const typeGroups = groupSpendByType(subs);

  // Fall back to "All" if the selected type no longer exists (e.g. its last subscription was deleted).
  const activeFilter = typeGroups.some((t) => t.key === filter) ? filter : ALL_TYPES;

  const filteredSubs =
    activeFilter === ALL_TYPES ? subs : subs.filter((s) => typeKey(s.type) === activeFilter);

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

        <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
          {filteredSubs.map((s) => (
            <SubscriptionCard key={s.id} subscription={s} onDelete={remove} />
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-5 text-white">
      <h1 className="text-center text-3xl font-bold text-sky-400">
        <span aria-hidden="true">🚀 </span>Subscription Manager
      </h1>

      <p className="mt-3 text-center text-xl font-semibold">
        Total: {formatPrice(sumPrices(subs))}
      </p>

      <div className="mt-5">
        <ErrorBanner message={error} onRetry={refresh} />
      </div>

      <TypeFilter
        groups={typeGroups}
        total={subs.length}
        value={activeFilter}
        onChange={setFilter}
      />

      <SubscriptionForm
        onAdd={add}
        typeSuggestions={typeGroups.filter((t) => t.key).map((t) => t.name)}
      />

      {content}
    </div>
  );
}
