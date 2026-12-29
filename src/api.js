import axios from "axios";
import { expireSession, getSession } from "./session";

export const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8081",
  timeout: 10000,
});

// Identify the user on every request, and go back to signing in when the server stops accepting
// the token (it expires after a day). `sentToken` ties a late 401 to the session it belongs to.
client.interceptors.request.use((config) => {
  const token = getSession()?.token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    config.sentToken = token;
  }
  return config;
});
client.interceptors.response.use(undefined, (err) => {
  if (err.response?.status === 401 && err.config?.sentToken) expireSession(err.config.sentToken);
  return Promise.reject(err);
});

// Both resolve to a session: { token, user: { id, email } }.
export const login = (credentials) =>
  client.post("/auth/login", credentials).then((res) => res.data);
export const register = (credentials) =>
  client.post("/auth/register", credentials).then((res) => res.data);

export const getSubscriptions = () => client.get("/subscriptions").then((res) => res.data);

export const createSubscription = (subscription) =>
  client.post("/subscriptions", subscription).then((res) => res.data);

export const deleteSubscription = (id) => client.delete(`/subscriptions/${id}`);

export const updateSubscription = (id, subscription) =>
  client.put(`/subscriptions/${id}`, subscription).then((res) => res.data);

// Creates all or none (one transaction on the server).
export const importSubscriptions = (subscriptions) =>
  client.post("/subscriptions/import", subscriptions).then((res) => res.data);
