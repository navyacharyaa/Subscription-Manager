import { useState } from "react";

const STORAGE_KEY = "monthly-budget";

// Storage can be unavailable (private mode, blocked site data); then the budget just isn't
// remembered between visits.
const load = () => {
  try {
    const value = Number(localStorage.getItem(STORAGE_KEY));
    return value > 0 ? value : null;
  } catch {
    return null;
  }
};

const save = (value) => {
  try {
    if (value === null) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // ignore: see above
  }
};

// The monthly budget in rupees, or null when none is set. Kept in this browser only: it's a
// personal display preference, not subscription data.
export function useBudget() {
  const [budget, setBudgetState] = useState(load);

  const setBudget = (value) => {
    const next = value > 0 ? value : null;
    save(next);
    setBudgetState(next);
  };

  return { budget, setBudget };
}
