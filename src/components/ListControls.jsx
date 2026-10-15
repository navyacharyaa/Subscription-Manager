import { ALL_STATUSES, SORT_OPTIONS, STATUSES } from "../utils";
import TypeFilter from "./TypeFilter";
import { Label, Select } from "./ui/Field";

// Filters and sort for the list. Search lives in the top bar.
// `statusFilter` is { value, onChange, counts, total } with counts per status.
export default function ListControls({ typeFilter, statusFilter, sortBy, onSort }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <TypeFilter {...typeFilter} />

      <div className="min-w-0 space-y-1.5">
        <Label htmlFor="sub-status">Status</Label>
        <Select
          id="sub-status"
          value={statusFilter.value}
          onChange={(e) => statusFilter.onChange(e.target.value)}
        >
          <option value={ALL_STATUSES}>All ({statusFilter.total})</option>
          {STATUSES.map((st) => (
            <option key={st.value} value={st.value}>
              {st.label} ({statusFilter.counts[st.value]})
            </option>
          ))}
        </Select>
      </div>

      <div className="min-w-0 space-y-1.5">
        <Label htmlFor="sub-sort">Sort by</Label>
        <Select id="sub-sort" value={sortBy} onChange={(e) => onSort(e.target.value)}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}
