import { useCallback, useEffect, useRef, useState } from "react";
import {
  createSubscription,
  deleteSubscription,
  getSubscriptions,
  importSubscriptions,
  updateSubscription,
} from "../api";

// The backend answers invalid input with 400 and an `errors` map of field name to message.
const fieldErrorsFrom = (err) => {
  const errors = err?.response?.status === 400 ? err.response.data?.errors : null;
  return errors && Object.keys(errors).length > 0 ? errors : null;
};

// Loads the subscription list and exposes add/update/remove/import actions that refresh it.
// Actions resolve to { ok: true } on success, or { ok: false, fieldErrors } on failure. When the
// server rejected specific fields, `fieldErrors` holds its messages for the form to show;
// otherwise the failure message goes to `error`.
export function useSubscriptions() {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Only the most recent fetch may update state, so a slow older response can't overwrite newer data.
  const latestRequest = useRef(0);

  // State is only set in the promise callbacks, never synchronously, so this is safe to call from an effect.
  const refresh = useCallback(() => {
    const request = ++latestRequest.current;
    const isLatest = () => request === latestRequest.current;
    return getSubscriptions().then(
      (data) => {
        if (!isLatest()) return;
        setSubs(data);
        setError(null);
        setLoading(false);
      },
      (err) => {
        if (!isLatest()) return;
        console.error(err);
        setError("Couldn't load subscriptions. Check that the server is running.");
        setLoading(false);
      },
    );
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const run = async (action, failureMessage) => {
    try {
      await action();
    } catch (err) {
      console.error(err);
      const fieldErrors = fieldErrorsFrom(err);
      setError(fieldErrors ? null : failureMessage);
      return { ok: false, fieldErrors };
    }
    setError(null);
    await refresh();
    return { ok: true };
  };

  const add = (subscription) =>
    run(() => createSubscription(subscription), "Couldn't add the subscription. Please try again.");

  const update = (id, subscription) =>
    run(
      () => updateSubscription(id, subscription),
      "Couldn't save your changes. Please try again.",
    );

  const remove = (id) =>
    run(() => deleteSubscription(id), "Couldn't delete the subscription. Please try again.");

  const importMany = (subscriptions) =>
    run(
      () => importSubscriptions(subscriptions),
      "Couldn't import the subscriptions. Nothing was saved; please try again.",
    );

  return { subs, loading, error, refresh, add, update, remove, importMany };
}
