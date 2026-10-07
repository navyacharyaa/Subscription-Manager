import { ALL_TYPES } from "../utils";

// `groups` comes from groupSpendByType, so the options always match the data.
export default function TypeFilter({ groups, total, value, onChange }) {
  return (
    <div className="my-5 text-center">
      <label htmlFor="sub-filter" className="mr-2">
        Filter by type:
      </label>
      <select
        id="sub-filter"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={groups.length === 0}
        className="rounded bg-white px-2 py-1 text-slate-900 disabled:opacity-60"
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
