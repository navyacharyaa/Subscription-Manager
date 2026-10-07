import { Cell, Legend, Pie, PieChart, Tooltip } from "recharts";
import { formatPrice } from "../utils";

const COLORS = ["#6366f1", "#22c55e", "#f97316", "#ef4444"];

// Loaded lazily from App, so recharts is kept out of the initial bundle.
export default function SpendChart({ data }) {
  return (
    <PieChart width={300} height={300}>
      <Pie data={data} dataKey="value" nameKey="name" outerRadius={100}>
        {data.map((entry, index) => (
          <Cell key={entry.key} fill={COLORS[index % COLORS.length]} />
        ))}
      </Pie>
      <Tooltip formatter={(value) => formatPrice(value)} />
      <Legend />
    </PieChart>
  );
}
