import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { formatPrice, formatPriceShort } from "../../utils";

const shortMonth = new Intl.DateTimeFormat("en-IN", { month: "short" });
const longMonth = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" });

const tick = { fill: "var(--fg-muted)", fontSize: 12 };
const tooltipStyle = {
  background: "var(--surface)",
  border: "1px solid var(--line)",
  borderRadius: 8,
  color: "var(--fg)",
  fontSize: 13,
};

// Bar chart of projected charges per month. `data` is projectMonthlyCharges() output.
// The bars are hidden from screen readers; a visually hidden table carries the same numbers.
// Loaded lazily from the overview, like the category chart.
export default function ProjectionChart({ data }) {
  const rows = data.map((b) => ({
    ...b,
    label: shortMonth.format(b.date),
    fullLabel: longMonth.format(b.date),
  }));

  return (
    <>
      <div aria-hidden="true">
        <BarChart
          responsive
          accessibilityLayer={false}
          data={rows}
          margin={{ top: 8, right: 4, bottom: 0, left: 4 }}
          style={{ width: "100%", height: 240 }}
        >
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={tick}
            interval="preserveStartEnd"
          />
          <YAxis
            tickFormatter={formatPriceShort}
            tickLine={false}
            axisLine={false}
            tick={tick}
            width={72}
          />
          <Tooltip
            cursor={{ fill: "var(--subtle)" }}
            formatter={(value) => [formatPrice(value), "Projected"]}
            labelFormatter={(_, payload) => payload?.[0]?.payload.fullLabel ?? ""}
            contentStyle={tooltipStyle}
            itemStyle={{ color: "var(--fg)" }}
          />
          <Bar dataKey="total" fill="var(--chart-1)" radius={[6, 6, 0, 0]} maxBarSize={36} />
        </BarChart>
      </div>

      <table className="sr-only">
        <caption>Projected charges by month</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Projected charges</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row">{r.fullLabel}</th>
              <td>
                {formatPrice(r.total)}
                {r.estimated && " (includes estimates)"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
