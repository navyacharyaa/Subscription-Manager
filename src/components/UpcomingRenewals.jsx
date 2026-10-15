import { BellOff, BellRing, CalendarCheck } from "lucide-react";
import {
  UPCOMING_DAYS,
  URGENT_DAYS,
  describeRenewal,
  formatPrice,
  isUrgent,
  nextRenewalDate,
  parseLocalDate,
  sumPrices,
  upcomingRenewals,
} from "../utils";
import Avatar from "./ui/Avatar";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import Card from "./ui/Card";

const dayFormat = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

function ReminderControl({ permission, enable }) {
  if (permission === "unsupported") return null;

  let content;
  if (permission === "granted") {
    content = (
      <p className="flex items-start gap-2">
        <BellRing className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
        Reminders are on. You'll get a browser notification {URGENT_DAYS} days before a renewal
        while this page is open.
      </p>
    );
  } else if (permission === "denied") {
    content = (
      <p className="flex items-start gap-2">
        <BellOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Notifications are blocked for this site. Allow them in your browser's site settings to get
        renewal reminders.
      </p>
    );
  } else {
    content = (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          Get a browser notification {URGENT_DAYS} days before a renewal (while this page is open).
        </p>
        <Button size="sm" onClick={enable}>
          <BellRing aria-hidden="true" />
          Remind me
        </Button>
      </div>
    );
  }

  return <div className="border-t border-line px-5 py-4 text-sm text-fg-muted">{content}</div>;
}

export default function UpcomingRenewals({ subs, reminders }) {
  const upcoming = upcomingRenewals(subs, UPCOMING_DAYS);
  const due = sumPrices(upcoming.map(({ sub }) => sub));

  return (
    <Card
      id="upcoming"
      title="Upcoming renewals"
      description={`Next ${UPCOMING_DAYS} days`}
      action={
        upcoming.length > 0 && (
          <p className="text-sm font-semibold text-fg tabular-nums">{formatPrice(due)} due</p>
        )
      }
    >
      {upcoming.length === 0 ? (
        <div className="flex items-center gap-3 px-5 py-6 text-sm text-fg-muted">
          <CalendarCheck className="size-5 shrink-0 text-success" aria-hidden="true" />
          <p>Nothing renews in the next {UPCOMING_DAYS} days.</p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {upcoming.map(({ sub, days }) => (
            <li key={sub.id} className="flex items-center gap-3 px-5 py-3">
              <Avatar name={sub.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-fg">{sub.name}</p>
                <p className="text-xs text-fg-muted">
                  {dayFormat.format(parseLocalDate(nextRenewalDate(sub)))}
                  {/* Small screens have no room for the badge, so the same words go here. */}
                  <span
                    className={
                      isUrgent(days) ? "font-medium text-danger-soft-fg sm:hidden" : "sm:hidden"
                    }
                  >
                    {" "}
                    · {describeRenewal(days)}
                  </span>
                </p>
              </div>
              <Badge tone={isUrgent(days) ? "danger" : "neutral"} className="hidden sm:inline-flex">
                {describeRenewal(days)}
              </Badge>
              <span className="text-sm font-semibold text-fg tabular-nums">
                {formatPrice(sub.price)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <ReminderControl {...reminders} />
    </Card>
  );
}
