"use client";

import {
  RadarChart as RechartsRadar,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";

export interface RadarDataPoint {
  criterio: string;
  [key: string]: number | string;
}

interface Props {
  data: RadarDataPoint[];
  series: { key: string; label: string; color: string }[];
  height?: number;
}

export function RadarChart({ data, series, height = 320 }: Props) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsRadar data={data}>
        <PolarGrid stroke="rgba(255,255,255,0.08)" />
        <PolarAngleAxis
          dataKey="criterio"
          tick={{ fill: "#8b8fa3", fontSize: 11 }}
        />
        <Tooltip
          contentStyle={{
            background: "#1a1f2e",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "12px",
            color: "#e8e9ed",
            fontSize: 12,
          }}
          formatter={(value) => [`${Number(value ?? 0).toFixed(1)} / 10`, ""]}
        />
        {series.map((s) => (
          <Radar
            key={s.key}
            name={s.label}
            dataKey={s.key}
            stroke={s.color}
            fill={s.color}
            fillOpacity={0.15}
            strokeWidth={2}
            dot={{ fill: s.color, r: 3 }}
          />
        ))}
        {series.length > 1 && (
          <Legend
            wrapperStyle={{ fontSize: 12, color: "#8b8fa3", paddingTop: "12px" }}
          />
        )}
      </RechartsRadar>
    </ResponsiveContainer>
  );
}
