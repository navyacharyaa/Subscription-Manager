import { useEffect, useRef, useState } from "react";
import {
  UNCATEGORIZED,
  billingPeriodOf,
  daysUntilRenewal,
  describeRenewal,
  formatPrice,
  isUrgent,
  monthlyCost,
  nextRenewalDate,
  statusOf,
  toFormValues,
  toPayload,
} from "../utils";
import SubscriptionForm from "./SubscriptionForm";

const smallButton = "cursor-pointer rounded px-3 py-1 text-sm font-medium disabled:cursor-wait";
const neutralButton = `${smallButton} bg-slate-200 text-slate-900 hover:bg-white`;

const STATUS_BADGES = {
  PAUSED: { label: "Paused", className: "bg-amber-300 text-slate-900" },
  CANCELLED: { label: "Cancelled", className: "bg-slate-300 text-slate-900" },
};

const INACTIVE_NOTES = {
  PAUSED: "Paused: won't renew until resumed",
  CANCELLED: "Cancelled: no further charges",
};

// `onUpdate(id, data)` and `onDelete(id)` resolve to { ok, fieldErrors }.
export default function SubscriptionCard({ subscription: s, onUpdate, onDelete, typeSuggestions }) {
  // "view", "edit" or "confirm-delete"
  const [mode, setMode] = useState("view");
  const [deleting, setDeleting] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const editButtonRef = useRef(null);
  const deleteButtonRef = useRef(null);
  const statusButtonRef = useRef(null);
  // When leaving edit or the delete confirmation, focus goes back to the button that opened it.
  const restoreFocusTo = useRef(null);
  // After a status change the clicked button is replaced (Pause → Resume), so focus its successor.
  const refocusStatusButton = useRef(false);

  const status = statusOf(s);

  useEffect(() => {
    if (mode === "view" && restoreFocusTo.current) {
      restoreFocusTo.current.current?.focus();
      restoreFocusTo.current = null;
    }
  }, [mode]);

  useEffect(() => {
    if (refocusStatusButton.current) {
      refocusStatusButton.current = false;
      statusButtonRef.current?.focus();
    }
  }, [status]);

  const backToView = (buttonRef) => {
    restoreFocusTo.current = buttonRef;
    setMode("view");
  };

  const save = async (data) => {
    const result = await onUpdate(s.id, data);
    if (result.ok) backToView(editButtonRef);
    return result;
  };

  const changeStatus = async (newStatus) => {
    setChangingStatus(true);
    refocusStatusButton.current = true;
    const { ok } = await onUpdate(s.id, { ...toPayload(toFormValues(s)), status: newStatus });
    if (!ok) refocusStatusButton.current = false; // unchanged; focus stays where it was
    setChangingStatus(false);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    const { ok } = await onDelete(s.id);
    setDeleting(false);
    // On success the card disappears; on failure, return to the Delete button.
    if (ok) setMode("view");
    else backToView(deleteButtonRef);
  };

  const active = status === "ACTIVE";
  const days = daysUntilRenewal(s); // null when inactive
  const urgent = isUrgent(days);
  const nextRenewal = active ? nextRenewalDate(s) : null;
  const period = billingPeriodOf(s);
  const badge = STATUS_BADGES[status];
  const headingId = `sub-${s.id}-name`;

  if (mode === "edit") {
    return (
      <article
        aria-labelledby={headingId}
        className="rounded-xl bg-slate-800 p-5 ring-2 ring-sky-400"
      >
        <h2 id={headingId} className="text-xl font-semibold">
          {s.name}
        </h2>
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
          showStatus
          className=""
        />
      </article>
    );
  }

  let cardClass = "bg-slate-800";
  if (urgent) cardClass = "bg-red-900";
  else if (!active) cardClass = "border border-dashed border-slate-500 bg-slate-900";

  return (
    <article
      aria-labelledby={headingId}
      className={`rounded-xl p-5 transition-colors ${cardClass}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 id={headingId} className="text-xl font-semibold">
          {s.name}
        </h2>
        {badge && (
          <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${badge.className}`}>
            {badge.label}
          </span>
        )}
      </div>
      <p className="mt-1">{s.type?.trim() || UNCATEGORIZED}</p>
      <p className={`mt-1 ${status === "CANCELLED" ? "text-slate-400 line-through" : ""}`}>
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

      {active ? (
        <p className={`mt-2 ${urgent ? "font-bold text-red-200" : "text-green-300"}`}>
          {urgent && <span aria-hidden="true">⚠ </span>}
          {describeRenewal(days)}
        </p>
      ) : (
        <p className="mt-2 text-slate-300">{INACTIVE_NOTES[status]}</p>
      )}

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
              className={neutralButton}
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              ref={editButtonRef}
              onClick={() => setMode("edit")}
              aria-label={`Edit ${s.name}`}
              className={`${smallButton} bg-sky-400 text-slate-900 hover:bg-sky-300`}
            >
              Edit
            </button>

            {/* The first status button shares statusButtonRef, so focus lands on its successor. */}
            {status === "ACTIVE" && (
              <button
                type="button"
                ref={statusButtonRef}
                onClick={() => changeStatus("PAUSED")}
                disabled={changingStatus}
                aria-label={`Pause ${s.name}`}
                className={neutralButton}
              >
                Pause
              </button>
            )}
            {status === "PAUSED" && (
              <button
                type="button"
                ref={statusButtonRef}
                onClick={() => changeStatus("ACTIVE")}
                disabled={changingStatus}
                aria-label={`Resume ${s.name}`}
                className={neutralButton}
              >
                Resume
              </button>
            )}
            {status === "CANCELLED" ? (
              <button
                type="button"
                ref={statusButtonRef}
                onClick={() => changeStatus("ACTIVE")}
                disabled={changingStatus}
                aria-label={`Reactivate ${s.name}`}
                className={neutralButton}
              >
                Reactivate
              </button>
            ) : (
              <button
                type="button"
                onClick={() => changeStatus("CANCELLED")}
                disabled={changingStatus}
                aria-label={`Mark ${s.name} as cancelled`}
                className={neutralButton}
              >
                Mark cancelled
              </button>
            )}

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
    </article>
  );
}
