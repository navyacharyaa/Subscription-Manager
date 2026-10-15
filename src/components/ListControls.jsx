import { ALL_STATUSES, SORT_OPTIONS, STATUSES } from "../utils";
import TypeFilter from "./TypeFilter";

const fieldClass = "rounded bg-white px-2 py-1.5 text-slate-900";

// `statusFilter` is { value, onChange, counts } with counts per status and `total`.
export default function ListControls({
  search,
  onSearch,
  typeFilter,
  statusFilter,
  sortBy,
  onSort,
}) {
  return (
    <div className="mt-8 flex flex-wrap items-end justify-center gap-4">
      <div className="flex w-full flex-col gap-1 sm:w-64">
        <label htmlFor="sub-search" className="text-sm font-medium">
          Search
        </label>
        <input
          id="sub-search"
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Name or type"
          autoComplete="off"
          className={fieldClass}
        />
      </div>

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
