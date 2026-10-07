import axios from "axios";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080",
  timeout: 10000,
});

export const getSubscriptions = () => client.get("/subscriptions").then((res) => res.data);

export const createSubscription = (subscription) =>
  client.post("/subscriptions", subscription).then((res) => res.data);

export const deleteSubscription = (id) => client.delete(`/subscriptions/${id}`);
