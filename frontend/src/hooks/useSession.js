import { useSyncExternalStore } from "react";
import { getSession, subscribeToSession } from "../session";

// The current session ({ token, user }), or null when signed out.
export const useSession = () => useSyncExternalStore(subscribeToSession, getSession);
