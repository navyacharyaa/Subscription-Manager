import Modal from "../ui/Modal";
import SubscriptionForm from "../SubscriptionForm";

// Add a subscription in a dialog. `onAdd(data)` resolves to { ok, fieldErrors }; the dialog
// closes when it succeeds. The form is recreated each time the dialog opens, so it starts empty.
export default function AddSubscriptionModal({ open, onAdd, onClose, typeSuggestions }) {
  const save = async (data) => {
    const result = await onAdd(data);
    if (result.ok) onClose();
    return result;
  };

  return (
    <Modal open={open} onClose={onClose} title="Add a subscription">
      <SubscriptionForm
        onSubmit={save}
        onCancel={onClose}
        typeSuggestions={typeSuggestions}
        failureMessage="Couldn't add the subscription. Nothing was saved; try again."
        autoFocus
        className=""
      />
    </Modal>
  );
}
