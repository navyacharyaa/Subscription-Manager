import { useEffect, useState } from "react";

// Which of the page sections (by element id) is currently being read, for highlighting the
// matching sidebar link. A section counts once its top passes just below the sticky top bar.
// `ids` must be a stable array (e.g. a module constant).
export function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const visible = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
        const first = ids.find((id) => visible.get(id));
        if (first) setActive(first);
      },
      // A band from just under the 64px top bar to 55% down the viewport.
      { rootMargin: "-72px 0px -45% 0px" },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);

  return active;
}
