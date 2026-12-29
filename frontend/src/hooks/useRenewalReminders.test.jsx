import { act, renderHook } from "@testing-library/react";
import { useRenewalReminders } from "./useRenewalReminders";

// YYYY-MM-DD for `offset` days from today, in local time (as the app parses it).
const inDays = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
};

const SUBS = [
  { id: 1, name: "Netflix", price: 649, renewalDate: inDays(2) },
  { id: 2, name: "Hotstar", price: 299, renewalDate: inDays(-1) },
  { id: 3, name: "Spotify", price: 119, renewalDate: inDays(10) },
  { id: 4, name: "iCloud", price: 75, renewalDate: null },
];

let shown;

const installNotification = (permission, granted = "granted") => {
  shown = [];
  class FakeNotification {
    static permission = permission;
    static requestPermission = vi.fn(async () => granted);
    constructor(title, options) {
      shown.push({ title, ...options });
    }
  }
  vi.stubGlobal("Notification", FakeNotification);
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("reports unsupported when the browser has no Notification API", () => {
  const { result } = renderHook(() => useRenewalReminders(SUBS, true));
  expect(result.current.permission).toBe("unsupported");
});

test("asks for permission, then notifies once per renewal within 3 days", async () => {
  installNotification("default");
  const { result } = renderHook(() => useRenewalReminders(SUBS, true));
  expect(result.current.permission).toBe("default");
  expect(shown).toEqual([]);

  await act(() => result.current.enable());

  expect(Notification.requestPermission).toHaveBeenCalled();
  expect(result.current.permission).toBe("granted");
  // Hotstar's date passed yesterday, so its next renewal is about a month away: no reminder yet.
  expect(shown.map((n) => n.title)).toEqual(["Netflix: Renews in 2 days"]);
  expect(shown[0].body).toContain("₹649.00");
});

test("does not repeat a reminder that was already shown, even after a reload", () => {
  installNotification("granted");
  const first = renderHook(() => useRenewalReminders(SUBS, true));
  expect(shown).toHaveLength(1);
  first.unmount();

  shown.length = 0;
  renderHook(() => useRenewalReminders(SUBS, true));
  expect(shown).toEqual([]);
});

test("reminds again when the renewal date changes", () => {
  installNotification("granted");
  renderHook(() => useRenewalReminders(SUBS, true));
  shown.length = 0;

  const renewed = [{ ...SUBS[0], renewalDate: inDays(1) }];
  renderHook(() => useRenewalReminders(renewed, true));
  expect(shown.map((n) => n.title)).toEqual(["Netflix: Renews tomorrow"]);
});

test("waits until the data has loaded", () => {
  installNotification("granted");
  const { rerender } = renderHook(({ ready }) => useRenewalReminders(SUBS, ready), {
    initialProps: { ready: false },
  });
  expect(shown).toEqual([]);

  rerender({ ready: true });
  expect(shown).toHaveLength(1);
});

test("stays quiet when permission was denied", () => {
  installNotification("denied");
  const { result } = renderHook(() => useRenewalReminders(SUBS, true));
  expect(result.current.permission).toBe("denied");
  expect(shown).toEqual([]);
});

describe("each billing period", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("reminds again when the next period comes round, without the stored date changing", () => {
    installNotification("granted");
    vi.useFakeTimers({ toFake: ["Date"] });
    const subs = [{ id: 9, name: "Netflix", price: 649, renewalDate: "2026-10-20" }];

    vi.setSystemTime(new Date(2026, 9, 18, 10, 0));
    renderHook(() => useRenewalReminders(subs, true)).unmount();
    expect(shown.map((n) => n.title)).toEqual(["Netflix: Renews in 2 days"]);

    // Same day: already reminded for the Oct 20 renewal.
    shown.length = 0;
    renderHook(() => useRenewalReminders(subs, true)).unmount();
    expect(shown).toEqual([]);

    // A month later the stored date is still Oct 20, but the next renewal is Nov 20.
    vi.setSystemTime(new Date(2026, 10, 18, 10, 0));
    renderHook(() => useRenewalReminders(subs, true));
    expect(shown.map((n) => [n.title, n.tag])).toEqual([
      ["Netflix: Renews in 2 days", "renewal-reminder:9:2026-11-20"],
    ]);
  });
});
