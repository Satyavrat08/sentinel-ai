"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

export interface IncidentTrendPoint {
  date: string;
  count: number;
  avg_risk: number;
}

interface IncidentTrendProps {
  data: IncidentTrendPoint[];
  loading?: boolean;
}

export function IncidentTrend({ data, loading }: IncidentTrendProps) {
  const chartData = data.map((d) => ({
    ...d,
    label: d.date.slice(5),
  }));

  return (
    <Card className="h-full min-h-[260px]">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Incident Trend (7d)</CardTitle>
        <p className="text-xs text-muted-foreground">Daily incident volume and average risk score</p>
      </CardHeader>
      {loading ? (
        <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
      ) : chartData.length === 0 ? (
        <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No incident data</div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="incidentGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.15)" vertical={false} />
            <XAxis dataKey="label" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
            <YAxis yAxisId="left" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
            <YAxis yAxisId="right" orientation="right" stroke="#f97316" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
            <Tooltip
              contentStyle={{
                background: "var(--sentinel-surface)",
                border: "1px solid var(--sentinel-border-color)",
                borderRadius: "8px",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            <Area yAxisId="left" type="monotone" dataKey="count" name="incidents" stroke="#8b5cf6" fill="url(#incidentGrad)" strokeWidth={2} />
            <Area yAxisId="right" type="monotone" dataKey="avg_risk" name="avg risk" stroke="#f97316" fill="transparent" strokeWidth={1.5} strokeDasharray="4 4" />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
