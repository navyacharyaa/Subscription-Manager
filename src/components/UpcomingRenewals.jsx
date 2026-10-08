import {
  UPCOMING_DAYS,
  URGENT_DAYS,
  describeRenewal,
  formatPrice,
  isUrgent,
  sumPrices,
  upcomingRenewals,
} from "../utils";

function ReminderControl({ permission, enable }) {
  if (permission === "unsupported") return null;

  let content;
  if (permission === "granted") {
    content = (
      <p>
        <span aria-hidden="true">🔔 </span>Reminders are on. You'll get a browser notification{" "}
        {URGENT_DAYS} days before a renewal while this page is open.
      </p>
    );
  } else if (permission === "denied") {
    content = (
      <p>
        Notifications are blocked for this site. Allow them in your browser's site settings to get
        renewal reminders.
      </p>
    );
  } else {
    content = (
      <>
        <button
          type="button"
          onClick={enable}
          className="cursor-pointer rounded bg-sky-400 px-3 py-1 font-medium text-slate-900 hover:bg-sky-300"
        >
          Remind me
        </button>
        <p className="mt-1">
          Get a browser notification {URGENT_DAYS} days before a renewal (while this page is open).
        </p>
      </>
    );
  }

  return (
    <div className="mt-4 border-t border-slate-700 pt-3 text-sm text-slate-300">{content}</div>
  );
}

export default function UpcomingRenewals({ subs, reminders }) {
  const upcoming = upcomingRenewals(subs, UPCOMING_DAYS);
  const due = sumPrices(upcoming.map(({ sub }) => sub));

  return (
    <section
      aria-labelledby="upcoming-heading"
      className="mx-auto mt-6 max-w-md rounded-xl bg-slate-800 p-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="upcoming-heading" className="text-lg font-semibold">
          Upcoming renewals
        </h2>
        <span className="text-sm text-slate-300">Next {UPCOMING_DAYS} days</span>
      </div>

      {upcoming.length === 0 ? (
        <p className="mt-2 text-slate-300">Nothing renews in the next {UPCOMING_DAYS} days.</p>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-slate-700">
            {upcoming.map(({ sub, days }) => (
              <li key={sub.id} className="flex items-baseline justify-between gap-3 py-2">
                <span>
                  <span className="font-medium">{sub.name}</span>{" "}
                  <span
                    className={isUrgent(days) ? "font-semibold text-red-300" : "text-slate-300"}
                  >
                    · {describeRenewal(days)}
                  </span>
                </span>
                <span className="shrink-0">{formatPrice(sub.price)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-right text-sm text-slate-300">{formatPrice(due)} due</p>
        </>
      )}

      <ReminderControl {...reminders} />
    </section>
  );
}
