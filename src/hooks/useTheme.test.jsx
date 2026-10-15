import { act, renderHook } from "@testing-library/react";
import { useTheme } from "./useTheme";

// A controllable stand-in for matchMedia("(prefers-color-scheme: dark)").
const mockSystemTheme = (dark) => {
  const listeners = new Set();
  const query = {
    matches: dark,
    addEventListener: (_, fn) => listeners.add(fn),
    removeEventListener: (_, fn) => listeners.delete(fn),
  };
  window.matchMedia = vi.fn(() => query);
  return {
    change(nowDark) {
      query.matches = nowDark;
      listeners.forEach((fn) => fn({ matches: nowDark }));
    },
  };
};

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

afterEach(() => {
  vi.restoreAllMocks();
  delete window.matchMedia;
});

test("defaults to following the system theme, live", () => {
  const system = mockSystemTheme(false);
  const { result } = renderHook(() => useTheme());

  expect(result.current.preference).toBe("system");
  expect(result.current.theme).toBe("light");
  expect(document.documentElement.dataset.theme).toBe("light");

  act(() => system.change(true));
  expect(result.current.theme).toBe("dark");
  expect(document.documentElement.dataset.theme).toBe("dark");
});

test("an explicit choice overrides the system and is remembered", () => {
  mockSystemTheme(true);
  const { result, unmount } = renderHook(() => useTheme());

  act(() => result.current.setPreference("light"));
  expect(result.current.theme).toBe("light");
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(localStorage.getItem("theme")).toBe("light");
  unmount();

  const again = renderHook(() => useTheme());
  expect(again.result.current.preference).toBe("light");
});

test("ignores unknown preferences, stored or set", () => {
  mockSystemTheme(false);
  localStorage.setItem("theme", "purple");
  const { result } = renderHook(() => useTheme());
  expect(result.current.preference).toBe("system");

  act(() => result.current.setPreference("sepia"));
  expect(result.current.preference).toBe("system");
});

test("still works when storage is unavailable", () => {
  mockSystemTheme(false);
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("SecurityError");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("SecurityError");
  });
  const { result } = renderHook(() => useTheme());
  expect(result.current.preference).toBe("system");

  act(() => result.current.setPreference("dark"));
  expect(result.current.theme).toBe("dark");
});

test("falls back to light when matchMedia isn't available", () => {
  const { result } = renderHook(() => useTheme());
  expect(result.current.theme).toBe("light");
});
