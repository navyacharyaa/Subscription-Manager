import { useState } from "react";
import Button from "../ui/Button";
import Modal from "../ui/Modal";

// Confirm deleting a subscription. `subscription` null = closed. Focus starts on Cancel, the
// safe choice. `onConfirm(id)` resolves to { ok }; the dialog closes either way (on failure
// the error banner explains what happened).
export default function DeleteSubscriptionModal({ subscription, onConfirm, onClose }) {
  const [deleting, setDeleting] = useState(false);

  const confirm = async () => {
    setDeleting(true);
    await onConfirm(subscription.id);
    setDeleting(false);
  };

  return (
    <Modal
      open={Boolean(subscription)}
      onClose={() => !deleting && onClose()}
      title={subscription ? `Delete ${subscription.name}?` : ""}
      description="This removes it from your list. You can't undo this."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={deleting} data-autofocus>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirm} aria-busy={deleting} disabled={deleting}>
            {deleting ? "Deleting…" : "Delete subscription"}
          </Button>
        </>
      }
    />
  );
}
