import { useState } from "react";
import { formatPrice } from "../utils";

// From this share of the budget, the meter turns amber as a warning.
const WARN_AT = 0.9;

const smallButton =
  "cursor-pointer rounded bg-subtle px-3 py-1 text-sm font-medium text-fg hover:bg-line";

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
            className="w-40 rounded border border-line-strong bg-surface px-2 py-1.5 text-fg aria-invalid:border-2 aria-invalid:border-danger"
          />
        </div>
        <button
          type="submit"
          className={`${smallButton} bg-primary py-1.5 text-on-primary! hover:bg-primary-hover`}
        >
          Save budget
        </button>
        <button type="button" onClick={() => setEditing(false)} className={`${smallButton} py-1.5`}>
          Cancel
        </button>
        {error && (
          <p id="budget-error" className="w-full text-center text-sm text-danger-soft-fg">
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
  const barColour = over ? "bg-danger" : warn ? "bg-warning" : "bg-success";
  const textColour = over
    ? "font-semibold text-danger-soft-fg"
    : warn
      ? "text-warning-soft-fg"
      : "text-fg-muted";

  return (
    <div className="mx-auto mt-3 max-w-md">
      <div aria-hidden="true" className="h-2 overflow-hidden rounded bg-subtle">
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
