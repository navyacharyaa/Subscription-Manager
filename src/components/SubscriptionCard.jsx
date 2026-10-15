import { useEffect, useRef, useState } from "react";
import {
  UNCATEGORIZED,
  billingPeriodOf,
  daysUntil,
  nextRenewalDate,
  describeRenewal,
  formatPrice,
  isUrgent,
  monthlyCost,
  toFormValues,
} from "../utils";
import SubscriptionForm from "./SubscriptionForm";

const smallButton = "cursor-pointer rounded px-3 py-1 text-sm font-medium disabled:cursor-wait";

// `onUpdate(id, data)` and `onDelete(id)` resolve to { ok, fieldErrors }.
export default function SubscriptionCard({ subscription: s, onUpdate, onDelete, typeSuggestions }) {
  // "view", "edit" or "confirm-delete"
  const [mode, setMode] = useState("view");
  const [deleting, setDeleting] = useState(false);
  const editButtonRef = useRef(null);
  const deleteButtonRef = useRef(null);
  // When leaving edit or the delete confirmation, focus goes back to the button that opened it.
  const restoreFocusTo = useRef(null);

  useEffect(() => {
    if (mode === "view" && restoreFocusTo.current) {
      restoreFocusTo.current.current?.focus();
      restoreFocusTo.current = null;
    }
  }, [mode]);

  const backToView = (buttonRef) => {
    restoreFocusTo.current = buttonRef;
    setMode("view");
  };

  const save = async (data) => {
    const result = await onUpdate(s.id, data);
    if (result.ok) backToView(editButtonRef);
    return result;
  };

  const confirmDelete = async () => {
    setDeleting(true);
    const { ok } = await onDelete(s.id);
    setDeleting(false);
    // On success the card disappears; on failure, return to the Delete button.
    if (ok) setMode("view");
    else backToView(deleteButtonRef);
  };

  const nextRenewal = nextRenewalDate(s);
  const days = daysUntil(nextRenewal);
  const urgent = isUrgent(days);
  const period = billingPeriodOf(s);

  if (mode === "edit") {
    return (
      <div className="rounded-xl bg-slate-800 p-5 ring-2 ring-sky-400">
        <h2 className="text-xl font-semibold">{s.name}</h2>
        <p className="text-sm text-slate-300">Editing</p>
        <SubscriptionForm
          idPrefix={`edit-${s.id}`}
          initialValues={toFormValues(s)}
          typeSuggestions={typeSuggestions}
          onSubmit={save}
          onCancel={() => backToView(editButtonRef)}
          submitLabel="Save"
          submittingLabel="Saving…"
          autoFocus
          className=""
        />
      </div>
    );
  }

  return (
    <div className={`rounded-xl p-5 transition-colors ${urgent ? "bg-red-900" : "bg-slate-800"}`}>
      <h2 className="text-xl font-semibold">{s.name}</h2>
      <p className="mt-1">{s.type?.trim() || UNCATEGORIZED}</p>
      <p className="mt-1">
        {formatPrice(s.price)} / {period}
        {period === "year" && (
          <span className="text-sm text-slate-300"> ({formatPrice(monthlyCost(s))} / month)</span>
        )}
      </p>
      {nextRenewal && (
        <p className="mt-1">
          <span aria-hidden="true">📅 </span>
          {nextRenewal}
        </p>
      )}

      <p className={`mt-2 ${urgent ? "font-bold text-red-200" : "text-green-300"}`}>
        {urgent && <span aria-hidden="true">⚠ </span>}
        {describeRenewal(days)}
      </p>

      <div className="mt-3">
        {mode === "confirm-delete" ? (
          <div
            role="group"
            aria-label={`Confirm deleting ${s.name}`}
            onKeyDown={(e) => e.key === "Escape" && !deleting && backToView(deleteButtonRef)}
          >
            <p className="mb-2">Delete {s.name}?</p>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className={`${smallButton} mr-2 bg-white text-red-700 hover:bg-red-50`}
            >
              {deleting ? "Deleting…" : "Yes, delete"}
            </button>
            <button
              type="button"
              onClick={() => backToView(deleteButtonRef)}
              disabled={deleting}
              autoFocus
              className={`${smallButton} bg-slate-200 text-slate-900 hover:bg-white`}
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              ref={editButtonRef}
              onClick={() => setMode("edit")}
              aria-label={`Edit ${s.name}`}
              className={`${smallButton} bg-sky-400 text-slate-900 hover:bg-sky-300`}
            >
              Edit
            </button>
            <button
              type="button"
              ref={deleteButtonRef}
              onClick={() => setMode("confirm-delete")}
              aria-label={`Delete ${s.name}`}
              className={`${smallButton} bg-white text-red-700 hover:bg-red-50`}
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
