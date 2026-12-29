// Who is signed in: { token, user: { id, email } }, or null. Kept in memory and in local storage,
// so it survives reloads and other tabs follow along.
const STORAGE_KEY = "session";

const load = () => {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return value?.token && value?.user?.id ? value : null;
  } catch {
    return null; // storage unavailable or not ours
  }
};

let session = load();
let expired = false;
const listeners = new Set();

const update = (next, hasExpired) => {
  session = next;
  expired = hasExpired;
  listeners.forEach((notify) => notify());
};

export const getSession = () => session;

// Whether the last session ended because the server stopped accepting it (not by signing out).
export const hasSessionExpired = () => expired;

export const setSession = (next) => {
  try {
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore: you stay signed in until the page is reloaded
  }
  update(next, false);
};

export const signOut = () => setSession(null);

// The server rejected `token`. Ignored if someone has signed in again since that request was sent.
export const expireSession = (token) => {
  if (!session || session.token !== token) return;
  setSession(null);
  update(null, true);
};

export const subscribeToSession = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// Signing in or out in another tab.
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY || e.key === null) update(load(), false);
});
