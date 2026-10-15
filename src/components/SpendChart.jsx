import { Cell, Legend, Pie, PieChart, Tooltip } from "recharts";
import { formatPrice } from "../utils";

const COLORS = ["#6366f1", "#22c55e", "#f97316", "#ef4444"];

// Loaded lazily from App, so recharts is kept out of the initial bundle.
// `responsive` makes the chart follow its CSS size: full width up to 400px, always square.
export default function SpendChart({ data }) {
  return (
    <PieChart responsive style={{ width: "100%", maxWidth: 400, aspectRatio: 1 }}>
      <Pie data={data} dataKey="value" nameKey="name" outerRadius="80%">
        {data.map((entry, index) => (
          <Cell key={entry.key} fill={COLORS[index % COLORS.length]} />
        ))}
      </Pie>
      <Tooltip formatter={(value) => formatPrice(value)} />
      {/* Labels in the text colour: slice colours as text fail contrast; the swatch shows the slice. */}
      <Legend formatter={(value) => <span className="text-fg">{value}</span>} />
    </PieChart>
  );
}
