import { Cell, Pie, PieChart, Tooltip } from "recharts";
import { formatPrice, formatPriceShort } from "../utils";

const COLORS = [1, 2, 3, 4, 5, 6].map((n) => `var(--chart-${n})`);
const MAX_SLICES = 5; // the rest are grouped as "Other" so colours never repeat

const tooltipStyle = {
  background: "var(--surface)",
  border: "1px solid var(--line)",
  borderRadius: 8,
  color: "var(--fg)",
  fontSize: 13,
};

// Donut of monthly spend per category, with a legend list that carries the actual numbers.
// `data` is groupSpendByType() output (sorted by spend). Loaded lazily from the overview, so
// recharts is kept out of the initial bundle.
export default function SpendChart({ data }) {
  const slices =
    data.length > MAX_SLICES + 1
      ? [
          ...data.slice(0, MAX_SLICES),
          {
            key: "__other__",
            name: "Other",
            value: data.slice(MAX_SLICES).reduce((sum, d) => sum + d.value, 0),
          },
        ]
      : data;
  const total = slices.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,13rem)_1fr]">
      {/* The legend list below has the same information, so the drawing is hidden from screen
          readers; recharts' keyboard layer is off so nothing focusable is hidden. */}
      <div aria-hidden="true" className="relative mx-auto w-full max-w-52">
        <PieChart responsive accessibilityLayer={false} style={{ width: "100%", aspectRatio: 1 }}>
          <Pie
            data={slices}
            dataKey="value"
            nameKey="name"
            innerRadius="64%"
            outerRadius="100%"
            paddingAngle={slices.length > 1 ? 2 : 0}
            stroke="var(--surface)"
            strokeWidth={2}
            rootTabIndex={-1}
          >
            {slices.map((entry, index) => (
              <Cell key={entry.key} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => formatPrice(value)}
            contentStyle={tooltipStyle}
            itemStyle={{ color: "var(--fg)" }}
          />
        </PieChart>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-semibold tracking-tight text-fg tabular-nums">
            {formatPriceShort(total)}
          </span>
          <span className="text-xs text-fg-muted">per month</span>
        </div>
      </div>

      <ul aria-label="Monthly spend by category" className="space-y-2.5">
        {slices.map((d, index) => (
          <li key={d.key} className="flex items-center gap-3 text-sm">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: COLORS[index % COLORS.length] }}
            />
            <span className="min-w-0 flex-1 truncate text-fg">{d.name}</span>
            <span className="text-fg tabular-nums">{formatPrice(d.value)}</span>
            <span className="w-10 text-right text-fg-muted tabular-nums">
              {total > 0 ? Math.round((d.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
