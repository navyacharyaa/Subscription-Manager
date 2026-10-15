import { useState } from "react";
import { Target } from "lucide-react";
import { formatPrice } from "../utils";
import Button from "./ui/Button";
import Card from "./ui/Card";
import { Field, Input } from "./ui/Field";
import { cn } from "./ui/cn";

// From this share of the budget, the meter turns amber as a warning.
const WARN_AT = 0.9;

// Monthly budget: set it, see spend against it, change or remove it.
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

  let body;
  if (editing) {
    body = (
      <form
        onSubmit={submit}
        onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
        noValidate
        className="flex flex-wrap items-start gap-3"
      >
        <Field
          label="Monthly budget (₹)"
          htmlFor="budget-amount"
          error={error}
          errorId="budget-error"
          className="w-full sm:w-56"
        >
          <Input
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
          />
        </Field>
        {/* Offset by the label's height (20px line + 6px gap) so the buttons line up with the
            input, with or without an error below it. */}
        <div className="flex gap-2 sm:mt-[1.625rem]">
          <Button type="submit" variant="primary">
            Save budget
          </Button>
          <Button variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
      </form>
    );
  } else if (!budget) {
    body = (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-fg-muted">
          Set a limit for your monthly spend and see how close you are.
        </p>
        <Button onClick={startEditing}>
          <Target aria-hidden="true" />
          Set a monthly budget
        </Button>
      </div>
    );
  } else {
    const used = monthlyTotal / budget;
    const over = monthlyTotal > budget;
    const warn = !over && used >= WARN_AT;
    const barColour = over ? "bg-danger" : warn ? "bg-warning" : "bg-success";
    const textColour = over
      ? "font-semibold text-danger-soft-fg"
      : warn
        ? "font-medium text-warning-soft-fg"
        : "text-fg-muted";

    body = (
      <>
        <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-subtle">
          <div
            className={cn("h-full rounded-full transition-[width] duration-300", barColour)}
            style={{ width: `${Math.min(used, 1) * 100}%` }}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className={cn("text-sm", textColour)}>
            {over
              ? `Over budget by ${formatPrice(monthlyTotal - budget)}`
              : `${formatPrice(budget - monthlyTotal)} left of ${formatPrice(budget)} / month`}
            {warn && ` (${Math.round(used * 100)}% used)`}
          </p>
          <div className="flex gap-2">
            <Button size="sm" onClick={startEditing}>
              Change budget
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onSetBudget(null)}>
              Remove budget
            </Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <Card title="Monthly budget" id="budget">
      <div className="p-5">{body}</div>
    </Card>
  );
}
