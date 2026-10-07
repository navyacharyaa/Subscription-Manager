import { useState } from "react";
import { validateSubscription } from "../utils";

const EMPTY_FORM = { name: "", type: "", price: "", renewalDate: "" };

const labelClass = "mt-3 block text-sm font-medium";
const inputClass =
  "mt-1 w-full rounded border border-slate-600 bg-white p-2.5 text-slate-900 aria-invalid:border-2 aria-invalid:border-red-400";

// `onAdd` resolves to true when the subscription was saved; the form is only cleared then.
export default function SubscriptionForm({ onAdd, typeSuggestions }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateSubscription(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    const saved = await onAdd({
      name: form.name.trim(),
      type: form.type.trim(),
      price: Number(form.price),
      renewalDate: form.renewalDate || null,
    });
    setSubmitting(false);
    if (saved) setForm(EMPTY_FORM);
  };

  const fieldProps = (field) => ({
    id: `sub-${field}`,
    value: form[field],
    onChange: (e) => {
      setForm({ ...form, [field]: e.target.value });
      if (errors[field]) setErrors({ ...errors, [field]: undefined });
    },
    className: inputClass,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `sub-${field}-error` : undefined,
  });

  const fieldError = (field) =>
    errors[field] && (
      <p id={`sub-${field}-error`} className="mt-1 text-sm text-red-300">
        {errors[field]}
      </p>
    );

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-md">
      <label htmlFor="sub-name" className={labelClass}>
        Name
      </label>
      <input {...fieldProps("name")} required autoComplete="off" />
      {fieldError("name")}

      <label htmlFor="sub-type" className={labelClass}>
        Type
      </label>
      <input
        {...fieldProps("type")}
        required
        list="sub-type-options"
        autoComplete="off"
        placeholder="e.g. OTT, Music, Gaming"
      />
      <datalist id="sub-type-options">
        {typeSuggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {fieldError("type")}

      <label htmlFor="sub-price" className={labelClass}>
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
      {fieldError("price")}

      <label htmlFor="sub-renewalDate" className={labelClass}>
        Renewal date
      </label>
      <input {...fieldProps("renewalDate")} type="date" />
      {fieldError("renewalDate")}

      <button
        type="submit"
        disabled={submitting}
        className="mt-4 w-full cursor-pointer rounded bg-sky-400 p-2.5 font-semibold text-slate-900 hover:bg-sky-300 disabled:cursor-wait disabled:opacity-70"
      >
        {submitting ? "Adding…" : "Add"}
      </button>
    </form>
  );
}
