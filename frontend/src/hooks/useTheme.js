import { useEffect, useState } from "react";

// Keep in sync with the inline script in index.html, which applies the theme before first paint.
export const THEME_STORAGE_KEY = "theme";
export const THEME_PREFERENCES = ["light", "dark", "system"];

const darkQuery = () =>
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

const loadPreference = () => {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return THEME_PREFERENCES.includes(value) ? value : "system";
  } catch {
    return "system"; // storage unavailable: follow the OS
  }
};

const apply = (theme) => {
  document.documentElement.dataset.theme = theme;
};

// The user's theme preference ("light", "dark" or "system") and the theme actually shown.
// "system" follows the OS setting, including changes while the page is open.
export function useTheme() {
  const [preference, setPreferenceState] = useState(loadPreference);
  const [systemDark, setSystemDark] = useState(() => Boolean(darkQuery()?.matches));

  useEffect(() => {
    const query = darkQuery();
    if (!query) return undefined;
    const onChange = (e) => setSystemDark(e.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const theme = preference === "system" ? (systemDark ? "dark" : "light") : preference;

  useEffect(() => {
    apply(theme);
  }, [theme]);

  const setPreference = (value) => {
    if (!THEME_PREFERENCES.includes(value)) return;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, value);
    } catch {
      // ignore: the choice still applies until the page is reloaded
    }
    setPreferenceState(value);
  };

  return { preference, theme, setPreference };
}
