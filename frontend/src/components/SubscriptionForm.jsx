import { useEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import { BILLING_CYCLES, EMPTY_FORM, STATUSES, toPayload, validateSubscription } from "../utils";
import Button from "./ui/Button";
import { Field, Input, Select } from "./ui/Field";

// The add and edit form (shown in dialogs).
// `onSubmit` resolves to { ok, fieldErrors }. Field errors from the server appear under their
// fields; any other failure shows `failureMessage` at the top of the form, because the page's
// error banner is hidden behind an open dialog. `idPrefix` keeps ids unique between forms.
export default function SubscriptionForm({
  onSubmit,
  typeSuggestions,
  initialValues = EMPTY_FORM,
  idPrefix = "sub",
  submitLabel = "Add",
  submittingLabel = "Adding…",
  failureMessage = "Something went wrong. Nothing was saved; try again.",
  onCancel,
  autoFocus = false,
  showStatus = false,
  className = "",
}) {
  const [form, setForm] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [failed, setFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef(null);
  const alertRef = useRef(null);
  // Bumped after each failed submit, so the effect below runs even if the errors look the same.
  const [failedAttempt, setFailedAttempt] = useState(0);

  // After a failed submit, show what went wrong: in a scrolling dialog the problem may be out of
  // view. Focus the first invalid field (standard practice), or scroll the general message in.
  useEffect(() => {
    if (failedAttempt === 0) return;
    const invalid = formRef.current?.querySelector('[aria-invalid="true"]');
    if (invalid) invalid.focus();
    else alertRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [failedAttempt]);

  const id = (field) => `${idPrefix}-${field}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateSubscription(form);
    setErrors(validationErrors);
    setFailed(false);
    if (Object.keys(validationErrors).length > 0) {
      setFailedAttempt((n) => n + 1);
      return;
    }

    setSubmitting(true);
    const result = await onSubmit(toPayload(form));
    setSubmitting(false);
    if (result.ok) {
      if (!onCancel) setForm(EMPTY_FORM); // used inline: ready for the next one
    } else if (result.fieldErrors) {
      setErrors(result.fieldErrors);
      setFailedAttempt((n) => n + 1);
    } else {
      setFailed(true);
      setFailedAttempt((n) => n + 1);
    }
  };

  const fieldProps = (field) => ({
    id: id(field),
    value: form[field],
    onChange: (e) => {
      setForm({ ...form, [field]: e.target.value });
      if (errors[field]) setErrors({ ...errors, [field]: undefined });
    },
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? id(`${field}-error`) : undefined,
  });

  const fieldBits = (field) => ({
    htmlFor: id(field),
    error: errors[field],
    errorId: id(`${field}-error`),
  });

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onKeyDown={(e) => onCancel && e.key === "Escape" && !submitting && onCancel()}
      noValidate
      className={className}
    >
      <div role="alert" ref={alertRef}>
        {failed && (
          <p className="mb-4 flex items-start gap-2 rounded-lg border border-danger/40 bg-danger-soft p-3 text-sm text-danger-soft-fg">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {failureMessage}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" {...fieldBits("name")} className="sm:col-span-2">
          <Input
            {...fieldProps("name")}
            required
            autoComplete="off"
            placeholder="Netflix"
            // Inside a dialog React's autoFocus is too early; Modal focuses data-autofocus instead.
            data-autofocus={autoFocus || undefined}
          />
        </Field>

        <Field label="Type" {...fieldBits("type")} className="sm:col-span-2">
          <Input
            {...fieldProps("type")}
            required
            list={id("type-options")}
            autoComplete="off"
            placeholder="OTT, Music, Gaming…"
          />
          <datalist id={id("type-options")}>
            {typeSuggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </Field>

        <Field label="Price (₹)" {...fieldBits("price")}>
          <Input
            {...fieldProps("price")}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            required
            placeholder="649"
            className="tabular-nums"
          />
        </Field>

        <Field label="Billed" {...fieldBits("billingCycle")}>
          <Select {...fieldProps("billingCycle")}>
            {BILLING_CYCLES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Renewal date"
          hint="Optional. Passed dates move forward automatically."
          {...fieldBits("renewalDate")}
          className={showStatus ? "" : "sm:col-span-2"}
        >
          <Input {...fieldProps("renewalDate")} type="date" />
        </Field>

        {showStatus && (
          <Field label="Status" {...fieldBits("status")}>
            <Select {...fieldProps("status")}>
              {STATUSES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" aria-busy={submitting} disabled={submitting}>
          {submitting ? submittingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}
