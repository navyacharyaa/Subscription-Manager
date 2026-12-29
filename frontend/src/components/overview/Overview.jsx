import { lazy, Suspense } from "react";
import { CalendarClock, Layers, PiggyBank, Plus, Sparkles, Wallet } from "lucide-react";
import { URGENT_DAYS, formatPrice, isUrgent, projectMonthlyCharges, sumPrices } from "../../utils";
import BudgetMeter from "../BudgetMeter";
import ChartErrorBoundary from "../ChartErrorBoundary";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Skeleton from "../ui/Skeleton";
import RenewalAlert from "./RenewalAlert";
import StatCard from "./StatCard";

// recharts is most of the bundle, so both charts load on demand.
const SpendChart = lazy(() => import("../SpendChart"));
const ProjectionChart = lazy(() => import("./ProjectionChart"));

function OverviewSkeleton() {
  // The subscriptions list announces "Loading subscriptions…"; these are visual only.
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-line bg-surface p-5 shadow-card">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-4 h-7 w-32" />
            <Skeleton className="mt-2 h-3.5 w-24" />
          </div>
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

function EmptyOverview({ onAdd }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-fg">
        <Sparkles className="size-6" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-fg">Start tracking your subscriptions</h3>
      <p className="mt-1 max-w-sm text-sm text-fg-muted">
        Add what you pay for to see your monthly spend, what renews next, and where you could save.
      </p>
      <Button variant="primary" onClick={onAdd} className="mt-5">
        <Plus aria-hidden="true" />
        Add your first subscription
      </Button>
    </div>
  );
}

const monthYear = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" });

const chartFallback = <Skeleton className="h-56 w-full" />;

export default function Overview({
  loading,
  loadFailed,
  subs,
  monthlyTotal,
  monthlySavings,
  statusCounts,
  upcoming,
  chartData,
  budget,
  onSetBudget,
  onAdd,
}) {
  let body;
  if (loading) {
    body = <OverviewSkeleton />;
  } else if (subs.length === 0 && loadFailed) {
    // The error banner explains why; inviting a first subscription would look like lost data.
    body = <p className="text-sm text-fg-muted">Not available right now.</p>;
  } else if (subs.length === 0) {
    body = <EmptyOverview onAdd={onAdd} />;
  } else {
    const inactiveCount = statusCounts.PAUSED + statusCounts.CANCELLED;
    const urgentCount = upcoming.filter(({ days }) => isUrgent(days)).length;
    const dueThisWeek = sumPrices(upcoming.map(({ sub }) => sub));
    const projection = projectMonthlyCharges(subs);
    const projectionTotal = projection.reduce((sum, b) => sum + b.total, 0);
    // Calendar months, so charges already made this month aren't in the total.
    const projectionRange = `${monthYear.format(projection[0].date)} – ${monthYear.format(projection.at(-1).date)}`;
    const hasEstimates = projection.some((b) => b.estimated);

    body = (
      <div className="space-y-6">
        <RenewalAlert upcoming={upcoming} />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Monthly spend"
            icon={Wallet}
            tone="primary"
            value={formatPrice(monthlyTotal)}
            suffix="/ month"
            detail={`${formatPrice(monthlyTotal * 12)} / year`}
          />
          <StatCard
            label="Active subscriptions"
            icon={Layers}
            tone="success"
            value={statusCounts.ACTIVE}
            detail={
              inactiveCount > 0
                ? `${statusCounts.PAUSED} paused · ${statusCounts.CANCELLED} cancelled`
                : "All active"
            }
          />
          <StatCard
            label="Renewing in 7 days"
            icon={CalendarClock}
            tone={urgentCount > 0 ? "warning" : "neutral"}
            value={upcoming.length}
            detail={
              upcoming.length > 0
                ? `${formatPrice(dueThisWeek)} due${urgentCount > 0 ? ` · ${urgentCount} within ${URGENT_DAYS} days` : ""}`
                : "Nothing due this week"
            }
          />
          <StatCard
            label="Monthly savings"
            icon={PiggyBank}
            tone="success"
            value={formatPrice(monthlySavings)}
            suffix="/ month"
            detail={
              inactiveCount > 0
                ? `From ${inactiveCount} paused or cancelled`
                : "Pause or cancel one to save"
            }
          />
        </div>

        <BudgetMeter monthlyTotal={monthlyTotal} budget={budget} onSetBudget={onSetBudget} />

        <div className="grid gap-6 lg:grid-cols-5">
          <Card
            id="spend-by-category"
            title="Spending by category"
            description="Monthly cost of active subscriptions"
            className="lg:col-span-2"
          >
            <div className="p-5">
              {chartData.length > 0 ? (
                <ChartErrorBoundary>
                  <Suspense fallback={chartFallback}>
                    <SpendChart data={chartData} />
                  </Suspense>
                </ChartErrorBoundary>
              ) : (
                <p className="py-10 text-center text-sm text-fg-muted">
                  No active subscriptions to chart.
                </p>
              )}
            </div>
          </Card>

          <Card
            id="projected-charges"
            title="Projected charges"
            description={`Still to come, ${projectionRange}: ${formatPrice(projectionTotal)}`}
            className="lg:col-span-3"
          >
            <div className="p-5">
              <ChartErrorBoundary>
                <Suspense fallback={chartFallback}>
                  <ProjectionChart data={projection} />
                </Suspense>
              </ChartErrorBoundary>
              <p className="mt-3 text-xs text-fg-subtle">
                Based on renewal dates and billing cycles of active subscriptions.
                {hasEstimates && " Yearly plans without a renewal date are spread evenly."}
              </p>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <section id="overview" aria-labelledby="overview-heading" className="scroll-mt-24">
      <h2 id="overview-heading" className="text-lg font-semibold tracking-tight text-fg">
        Overview
      </h2>
      <div className="mt-4">{body}</div>
    </section>
  );
}
