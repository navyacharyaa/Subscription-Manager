import { useCallback, useEffect, useRef, useState } from "react";
import { createSubscription, deleteSubscription, getSubscriptions } from "../api";

// Loads the subscription list and exposes add/remove actions that refresh it.
// Actions resolve to true on success and false on failure (the message is in `error`).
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
      setError(failureMessage);
      return false;
    }
    setError(null);
    await refresh();
    return true;
  };

  const add = (subscription) =>
    run(() => createSubscription(subscription), "Couldn't add the subscription. Please try again.");

  const remove = (id) =>
    run(() => deleteSubscription(id), "Couldn't delete the subscription. Please try again.");

  return { subs, loading, error, refresh, add, remove };
}
