import { toFormValues } from "../../utils";
import Modal from "../ui/Modal";
import SubscriptionForm from "../SubscriptionForm";

// Edit a subscription in a dialog. `subscription` null = closed.
// `onSave(subscription, data)` resolves to { ok, fieldErrors }; the dialog closes when it succeeds.
export default function EditSubscriptionModal({ subscription, onSave, onClose, typeSuggestions }) {
  const save = async (data) => {
    const result = await onSave(subscription, data);
    if (result.ok) onClose();
    return result;
  };

  return (
    <Modal
      open={Boolean(subscription)}
      onClose={onClose}
      title={subscription ? `Edit ${subscription.name}` : ""}
    >
      {subscription && (
        <SubscriptionForm
          // A fresh form for each subscription, so values never leak between them.
          key={subscription.id}
          idPrefix={`edit-${subscription.id}`}
          initialValues={toFormValues(subscription)}
          typeSuggestions={typeSuggestions}
          onSubmit={save}
          onCancel={onClose}
          submitLabel="Save changes"
          submittingLabel="Saving…"
          failureMessage="Couldn't save your changes. Nothing was saved; try again."
          autoFocus
          showStatus
          className=""
        />
      )}
    </Modal>
  );
}
