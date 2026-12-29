import { client } from "./api";
import { getSession, hasSessionExpired, setSession } from "./session";

const SESSION = { token: "abc", user: { id: "u", email: "u@example.com" } };
const respond = (status) => (config) =>
  status < 400
    ? Promise.resolve({ status, data: [], config, headers: {} })
    : Promise.reject(Object.assign(new Error("failed"), { config, response: { status } }));

test("sends the token, and only when signed in", async () => {
  setSession(SESSION);
  const signedIn = await client.get("/subscriptions", { adapter: respond(200) });
  expect(signedIn.config.headers.Authorization).toBe("Bearer abc");

  setSession(null);
  const signedOut = await client.get("/subscriptions", { adapter: respond(200) });
  expect(signedOut.config.headers.Authorization).toBeUndefined();
});

test("a 401 ends the session; other errors don't", async () => {
  setSession(SESSION);
  await expect(client.get("/subscriptions", { adapter: respond(500) })).rejects.toThrow();
  expect(getSession()).toEqual(SESSION);
  await expect(client.get("/subscriptions", { adapter: respond(401) })).rejects.toThrow();
  expect(getSession()).toBeNull();
  expect(hasSessionExpired()).toBe(true);
});
