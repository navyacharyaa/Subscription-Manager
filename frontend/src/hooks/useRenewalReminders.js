import { useEffect, useState } from "react";
import {
  URGENT_DAYS,
  describeRenewal,
  formatPrice,
  nextRenewalDate,
  upcomingRenewals,
} from "../utils";

const isSupported = () => typeof window !== "undefined" && "Notification" in window;
const STORAGE_PREFIX = "renewal-reminder:";

// Remembers which reminders were shown, so each renewal is announced once per browser.
// Storage can be unavailable (private mode, blocked site data); then we may remind again next visit.
const alreadyNotified = (key) => {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
};

const markNotified = (key) => {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {
    // ignore: see above
  }
};

// Shows a browser notification for each renewal within URGENT_DAYS, once per subscription and
// renewal (so again every billing period). Only works while the page is open; there's no push backend.
export function useRenewalReminders(subs, ready) {
  const [permission, setPermission] = useState(() =>
    isSupported() ? Notification.permission : "unsupported",
  );

  useEffect(() => {
    if (!ready || permission !== "granted") return;
    for (const { sub, days } of upcomingRenewals(subs, URGENT_DAYS)) {
      // Keyed by the upcoming date, so each billing period gets its own reminder.
      const key = `${STORAGE_PREFIX}${sub.id}:${nextRenewalDate(sub)}`;
      if (alreadyNotified(key)) continue;
      try {
        new Notification(`${sub.name}: ${describeRenewal(days)}`, {
          body: `${formatPrice(sub.price)} · Subscription Manager`,
          tag: key,
        });
      } catch (err) {
        // Some browsers (e.g. Chrome on Android) only allow notifications from a service worker.
        console.error(err);
        return;
      }
      markNotified(key);
    }
  }, [subs, ready, permission]);

  const enable = async () => {
    if (!isSupported()) return;
    setPermission(await Notification.requestPermission());
  };

  return { permission, enable };
}
