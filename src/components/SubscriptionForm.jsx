import { useState } from "react";
import { BILLING_CYCLES, EMPTY_FORM, STATUSES, toPayload, validateSubscription } from "../utils";

const labelClass = "mt-3 block text-sm font-medium";
const inputClass =
  "mt-1 w-full rounded border border-line-strong bg-surface p-2.5 text-fg aria-invalid:border-2 aria-invalid:border-danger";

// Used both for adding (at the top of the page) and for editing (inside a card).
// `onSubmit` resolves to { ok, fieldErrors }: the form clears on success when adding, and shows
// any field errors the server returned. `idPrefix` keeps element ids unique when two forms exist.
export default function SubscriptionForm({
  onSubmit,
  typeSuggestions,
  initialValues = EMPTY_FORM,
  idPrefix = "sub",
  submitLabel = "Add",
  submittingLabel = "Adding…",
  onCancel,
  autoFocus = false,
  showStatus = false,
  className = "mx-auto max-w-md",
}) {
  const [form, setForm] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const id = (field) => `${idPrefix}-${field}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateSubscription(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    const result = await onSubmit(toPayload(form));
    setSubmitting(false);
    if (result.ok) {
      if (!onCancel) setForm(EMPTY_FORM); // adding: ready for the next one
    } else if (result.fieldErrors) {
      setErrors(result.fieldErrors);
    }
  };

  const fieldProps = (field) => ({
    id: id(field),
    value: form[field],
    onChange: (e) => {
      setForm({ ...form, [field]: e.target.value });
      if (errors[field]) setErrors({ ...errors, [field]: undefined });
    },
    className: inputClass,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? id(`${field}-error`) : undefined,
  });

  const fieldError = (field) =>
    errors[field] && (
      <p id={id(`${field}-error`)} className="mt-1 text-sm text-danger-soft-fg">
        {errors[field]}
      </p>
    );

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => onCancel && e.key === "Escape" && !submitting && onCancel()}
      noValidate
      className={className}
    >
      <label htmlFor={id("name")} className={labelClass}>
        Name
      </label>
      <input
        {...fieldProps("name")}
        required
        autoComplete="off"
        // Inside a dialog React's autoFocus is too early; Modal focuses data-autofocus instead.
        data-autofocus={autoFocus || undefined}
      />
      {fieldError("name")}

      <label htmlFor={id("type")} className={labelClass}>
        Type
      </label>
      <input
        {...fieldProps("type")}
        required
        list={id("type-options")}
        autoComplete="off"
        placeholder="e.g. OTT, Music, Gaming"
      />
      <datalist id={id("type-options")}>
        {typeSuggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {fieldError("type")}

      <div className="flex gap-3">
        <div className="flex-1">
          <label htmlFor={id("price")} className={labelClass}>
            Price (₹)
          </label>
          <input
            {...fieldProps("price")}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            required
          />
        </div>
        <div>
          <label htmlFor={id("billingCycle")} className={labelClass}>
            Billed
          </label>
          <select {...fieldProps("billingCycle")}>
            {BILLING_CYCLES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {fieldError("price")}
      {fieldError("billingCycle")}

      <label htmlFor={id("renewalDate")} className={labelClass}>
        Renewal date
      </label>
      <input {...fieldProps("renewalDate")} type="date" />
      {fieldError("renewalDate")}

      {showStatus && (
        <>
          <label htmlFor={id("status")} className={labelClass}>
            Status
          </label>
          <select {...fieldProps("status")}>
            {STATUSES.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>
          {fieldError("status")}
        </>
      )}

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="flex-1 cursor-pointer rounded bg-primary p-2.5 font-semibold text-on-primary hover:bg-primary-hover disabled:cursor-wait disabled:opacity-70"
        >
          {submitting ? submittingLabel : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="cursor-pointer rounded bg-subtle px-4 py-2.5 font-semibold text-fg hover:bg-line disabled:cursor-wait"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
