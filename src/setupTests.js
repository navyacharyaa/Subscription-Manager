// Adds jest-dom matchers (toBeInTheDocument, toHaveFocus, ...) to Vitest's expect.
import "@testing-library/jest-dom/vitest";
import { setSession } from "./session";

// Tests start signed in; the sign-in tests sign out first.
beforeEach(() => setSession({ token: "test", user: { id: "me", email: "me@example.com" } }));

// jsdom doesn't implement <dialog>'s modal methods; a minimal stand-in so Modal can open and
// close in tests. (Real browsers also trap focus and make the page inert, which jsdom can't.)
if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
}
