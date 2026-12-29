import { useState } from "react";

// One per user, as people may share a browser.
const storageKey = (userId) => `monthly-budget:${userId}`;
const OLD_STORAGE_KEY = "monthly-budget"; // from before accounts: goes to the first user to sign in

// Storage can be unavailable (private mode, blocked site data); then the budget just isn't
// remembered between visits.
const load = (userId) => {
  try {
    const old = localStorage.getItem(OLD_STORAGE_KEY);
    if (old !== null) {
      if (localStorage.getItem(storageKey(userId)) === null) {
        localStorage.setItem(storageKey(userId), old);
      }
      localStorage.removeItem(OLD_STORAGE_KEY);
    }
    const value = Number(localStorage.getItem(storageKey(userId)));
    return value > 0 ? value : null;
  } catch {
    return null;
  }
};

const save = (userId, value) => {
  try {
    if (value === null) localStorage.removeItem(storageKey(userId));
    else localStorage.setItem(storageKey(userId), String(value));
  } catch {
    // ignore: see above
  }
};

// The monthly budget in rupees, or null when none is set. Kept in this browser only: it's a
// personal display preference, not subscription data.
export function useBudget(userId) {
  const [budget, setBudgetState] = useState(() => load(userId));

  const setBudget = (value) => {
    const next = value > 0 ? value : null;
    save(userId, next);
    setBudgetState(next);
  };

  return { budget, setBudget };
}
