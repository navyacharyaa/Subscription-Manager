import { useEffect, useRef, useState } from "react";
import { UNCATEGORIZED, daysUntil, describeRenewal, formatPrice } from "../utils";

const smallButton = "cursor-pointer rounded px-3 py-1 text-sm font-medium disabled:cursor-wait";

// `onDelete` resolves to true when the subscription was deleted.
export default function SubscriptionCard({ subscription: s, onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const deleteButtonRef = useRef(null);
  // Set when leaving the confirmation without deleting, so focus goes back to the Delete button.
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (!confirming && restoreFocus.current) {
      restoreFocus.current = false;
      deleteButtonRef.current?.focus();
    }
  }, [confirming]);

  const cancel = () => {
    restoreFocus.current = true;
    setConfirming(false);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    const deleted = await onDelete(s.id);
    restoreFocus.current = !deleted;
    setDeleting(false);
    setConfirming(false);
  };

  const days = daysUntil(s.renewalDate);
  const urgent = days !== null && days <= 3;

  return (
    <div className={`rounded-xl p-5 transition-colors ${urgent ? "bg-red-900" : "bg-slate-800"}`}>
      <h2 className="text-xl font-semibold">{s.name}</h2>
      <p className="mt-1">{s.type?.trim() || UNCATEGORIZED}</p>
      <p className="mt-1">{formatPrice(s.price)}</p>
      {s.renewalDate && (
        <p className="mt-1">
          <span aria-hidden="true">📅 </span>
          {s.renewalDate}
        </p>
      )}

      <p className={`mt-2 ${urgent ? "font-bold text-red-200" : "text-green-300"}`}>
        {urgent && <span aria-hidden="true">⚠ </span>}
        {describeRenewal(days)}
      </p>

      <div className="mt-3">
        {confirming ? (
          <div
            role="group"
            aria-label={`Confirm deleting ${s.name}`}
            onKeyDown={(e) => e.key === "Escape" && !deleting && cancel()}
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
              onClick={cancel}
              disabled={deleting}
              autoFocus
              className={`${smallButton} bg-slate-200 text-slate-900 hover:bg-white`}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            ref={deleteButtonRef}
            onClick={() => setConfirming(true)}
            aria-label={`Delete ${s.name}`}
            className={`${smallButton} bg-white text-red-700 hover:bg-red-50`}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
