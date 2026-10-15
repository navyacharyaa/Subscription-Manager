import { ALL_STATUSES, SORT_OPTIONS, STATUSES } from "../utils";
import TypeFilter from "./TypeFilter";

const fieldClass = "rounded border border-line-strong bg-surface px-2 py-1.5 text-fg";

// `statusFilter` is { value, onChange, counts } with counts per status and `total`.
// Search lives in the top bar; these refine the list below it.
export default function ListControls({ typeFilter, statusFilter, sortBy, onSort }) {
  return (
    <div className="mt-8 flex flex-wrap items-end justify-center gap-4">
      <TypeFilter {...typeFilter} />

      <div className="flex flex-col gap-1">
        <label htmlFor="sub-status" className="text-sm font-medium">
          Status
        </label>
        <select
          id="sub-status"
          value={statusFilter.value}
          onChange={(e) => statusFilter.onChange(e.target.value)}
          className={fieldClass}
        >
          <option value={ALL_STATUSES}>All ({statusFilter.total})</option>
          {STATUSES.map((st) => (
            <option key={st.value} value={st.value}>
              {st.label} ({statusFilter.counts[st.value]})
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="sub-sort" className="text-sm font-medium">
          Sort by
        </label>
        <select
          id="sub-sort"
          value={sortBy}
          onChange={(e) => onSort(e.target.value)}
          className={fieldClass}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
