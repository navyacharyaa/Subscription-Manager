import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "./cn";

// Page numbers to show: all of them when there are few, otherwise the first, the last and the
// current page with its neighbours, with gaps ("…") between.
const pageList = (page, pageCount) => {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? ["gap-" + p, p] : [p]));
};

const pageButton =
  "flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg px-2.5 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50";

export default function Pagination({ page, pageCount, onChange, label = "Pagination" }) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label={label} className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        aria-label="Previous page"
        className={cn(pageButton, "text-fg-muted hover:bg-subtle hover:text-fg")}
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
      </button>
      {pageList(page, pageCount).map((p) =>
        typeof p === "string" ? (
          <span key={p} aria-hidden="true" className="px-1 text-fg-subtle">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-label={`Page ${p}`}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              pageButton,
              p === page
                ? "bg-primary-soft text-primary-soft-fg"
                : "text-fg-muted hover:bg-subtle hover:text-fg",
            )}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === pageCount}
        aria-label="Next page"
        className={cn(pageButton, "text-fg-muted hover:bg-subtle hover:text-fg")}
      >
        <ChevronRight className="size-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
