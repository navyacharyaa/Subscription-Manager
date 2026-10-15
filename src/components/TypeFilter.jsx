import { ALL_TYPES } from "../utils";

// `groups` comes from groupSpendByType, so the options always match the data.
export default function TypeFilter({ groups, total, value, onChange }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="sub-filter" className="text-sm font-medium">
        Filter by type
      </label>
      <select
        id="sub-filter"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={groups.length === 0}
        className="rounded border border-line-strong bg-surface px-2 py-1.5 text-fg disabled:opacity-60"
      >
        <option value={ALL_TYPES}>All ({total})</option>
        {groups.map((t) => (
          <option key={t.key} value={t.key}>
            {t.name} ({t.count})
          </option>
        ))}
      </select>
    </div>
  );
}
