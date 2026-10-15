import { useState } from "react";
import { formatPrice } from "../utils";

// From this share of the budget, the meter turns amber as a warning.
const WARN_AT = 0.9;

const smallButton =
  "cursor-pointer rounded bg-slate-200 px-3 py-1 text-sm font-medium text-slate-900 hover:bg-white";

export default function BudgetMeter({ monthlyTotal, budget, onSetBudget }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(null);

  const startEditing = () => {
    setDraft(budget ? String(budget) : "");
    setError(null);
    setEditing(true);
  };

  const submit = (e) => {
    e.preventDefault();
    const value = Number(draft);
    if (draft.trim() === "" || !Number.isFinite(value) || value <= 0) {
      setError("Enter an amount above zero");
      return;
    }
    onSetBudget(value);
    setEditing(false);
  };

  if (editing) {
    return (
      <form
        onSubmit={submit}
        onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
        noValidate
        className="mx-auto mt-3 flex max-w-md flex-wrap items-end justify-center gap-2"
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="budget-amount" className="text-sm font-medium">
            Monthly budget (₹)
          </label>
          <input
            id="budget-amount"
            type="number"
            inputMode="decimal"
            min="1"
            step="any"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setError(null);
            }}
            autoFocus
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "budget-error" : undefined}
            className="w-40 rounded bg-white px-2 py-1.5 text-slate-900 aria-invalid:border-2 aria-invalid:border-red-400"
          />
        </div>
        <button type="submit" className={`${smallButton} bg-sky-400 py-1.5 hover:bg-sky-300`}>
          Save budget
        </button>
        <button type="button" onClick={() => setEditing(false)} className={`${smallButton} py-1.5`}>
          Cancel
        </button>
        {error && (
          <p id="budget-error" className="w-full text-center text-sm text-red-300">
            {error}
          </p>
        )}
      </form>
    );
  }

  if (!budget) {
    return (
      <div className="mt-3 text-center">
        <button type="button" onClick={startEditing} className={smallButton}>
          Set a monthly budget
        </button>
      </div>
    );
  }

  const used = monthlyTotal / budget;
  const over = monthlyTotal > budget;
  const warn = !over && used >= WARN_AT;
  const barColour = over ? "bg-red-500" : warn ? "bg-amber-400" : "bg-green-400";
  const textColour = over
    ? "font-semibold text-red-300"
    : warn
      ? "text-amber-300"
      : "text-slate-300";

  return (
    <div className="mx-auto mt-3 max-w-md">
      <div aria-hidden="true" className="h-2 overflow-hidden rounded bg-slate-700">
        <div className={`h-full ${barColour}`} style={{ width: `${Math.min(used, 1) * 100}%` }} />
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p aria-live="polite" className={textColour}>
          {over
            ? `Over budget by ${formatPrice(monthlyTotal - budget)}`
            : `${formatPrice(budget - monthlyTotal)} left of ${formatPrice(budget)} / month`}
          {warn && ` (${Math.round(used * 100)}% used)`}
        </p>
        <span className="flex gap-2">
          <button type="button" onClick={startEditing} className={smallButton}>
            Change budget
          </button>
          <button type="button" onClick={() => onSetBudget(null)} className={smallButton}>
            Remove budget
          </button>
        </span>
      </div>
    </div>
  );
}
