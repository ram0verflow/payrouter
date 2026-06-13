import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface DataPoint {
  date: string;
  amount: number;
}

export default function SpendChart({ data }: { data: DataPoint[] }) {
  return (
    <div className="bg-bg-secondary border border-border rounded p-4">
      <div className="text-sm text-text-secondary mb-4">Spend over time</div>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data}>
          <CartesianGrid
            strokeDasharray="none"
            stroke="#252836"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "#5C5E6A", fontFamily: "ui-monospace, 'SF Mono', monospace" }}
            axisLine={{ stroke: "#252836" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#5C5E6A", fontFamily: "ui-monospace, 'SF Mono', monospace" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `$${v}`}
            width={50}
          />
          <Tooltip
            contentStyle={{
              background: "#1C1F2B",
              border: "1px solid #252836",
              borderRadius: "4px",
              fontSize: "13px",
              fontFamily: "ui-monospace, 'SF Mono', monospace",
              color: "#E8E9ED",
            }}
            formatter={(value: number) => [`$${value.toFixed(2)}`, "Spent"]}
            labelStyle={{ color: "#8B8D98" }}
            cursor={{ stroke: "#353848" }}
          />
          <Area
            type="monotone"
            dataKey="amount"
            stroke="#3D9A5F"
            strokeWidth={1.5}
            fill="#1A3D2A"
            fillOpacity={0.15}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
