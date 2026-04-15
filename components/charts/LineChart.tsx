"use client";

import {
  LineChart as RechartsLine,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

export interface LineDataPoint {
  label: string;
  puntaje: number;
}

interface Props {
  data: LineDataPoint[];
  height?: number;
}

export function LineChart({ data, height = 200 }: Props) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsLine data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis
          dataKey="label"
          tick={{ fill: "#6b6f82", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          domain={[0, 10]}
          ticks={[0, 2, 4, 6, 8, 10]}
          tick={{ fill: "#6b6f82", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={28}
        />
        <Tooltip
          contentStyle={{
            background: "#1a1f2e",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "12px",
            color: "#e8e9ed",
            fontSize: 12,
          }}
          formatter={(value) => [`${Number(value ?? 0).toFixed(1)} / 10`, "Puntaje"]}
        />
        <ReferenceLine y={7} stroke="rgba(34,197,94,0.2)" strokeDasharray="4 4" />
        <Line
          type="monotone"
          dataKey="puntaje"
          stroke="#1e6deb"
          strokeWidth={2.5}
          dot={{ fill: "#4d94ff", r: 4, strokeWidth: 0 }}
          activeDot={{ fill: "#4d94ff", r: 6, strokeWidth: 0 }}
        />
      </RechartsLine>
    </ResponsiveContainer>
  );
}
