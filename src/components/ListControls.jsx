import { SORT_OPTIONS } from "../utils";
import TypeFilter from "./TypeFilter";

const fieldClass = "rounded bg-white px-2 py-1.5 text-slate-900";

export default function ListControls({ search, onSearch, typeFilter, sortBy, onSort }) {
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
