import { BellRing } from "lucide-react";
import { URGENT_DAYS, describeRenewal, formatPrice, isUrgent } from "../../utils";

// Highlights renewals due within URGENT_DAYS. `upcoming` is upcomingRenewals() output.
// Not a live region: it describes the page as loaded rather than announcing a change.
export default function RenewalAlert({ upcoming }) {
  const urgent = upcoming.filter(({ days }) => isUrgent(days));
  if (urgent.length === 0) return null;

  return (
    <div className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning-soft p-4 text-warning-soft-fg">
      <BellRing className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">
          {urgent.length === 1
            ? `${urgent[0].sub.name} renews soon`
            : `${urgent.length} subscriptions renew in the next ${URGENT_DAYS} days`}
        </p>
        <ul className="mt-1 space-y-0.5">
          {urgent.map(({ sub, days }) => (
            <li key={sub.id}>
              {sub.name}: {describeRenewal(days).toLowerCase()} · {formatPrice(sub.price)}
            </li>
          ))}
        </ul>
      </div>
      <a
        href="#renewals"
        className="shrink-0 rounded-md px-2 py-1 text-sm font-semibold underline-offset-2 hover:underline"
      >
        Review
      </a>
    </div>
  );
}
