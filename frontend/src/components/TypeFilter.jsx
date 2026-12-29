import { ALL_TYPES } from "../utils";
import { Label, Select } from "./ui/Field";

// `groups` comes from groupSpendByType, so the options always match the data.
export default function TypeFilter({ groups, total, value, onChange }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor="sub-filter">Filter by type</Label>
      <Select
        id="sub-filter"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={groups.length === 0}
      >
        <option value={ALL_TYPES}>All ({total})</option>
        {groups.map((t) => (
          <option key={t.key} value={t.key}>
            {t.name} ({t.count})
          </option>
        ))}
      </Select>
    </div>
  );
}
