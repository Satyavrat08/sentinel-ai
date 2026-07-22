"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

const COLORS = ["#22c55e", "#eab308", "#f97316", "#ef4444"];

interface AlertsBySeverityProps {
  data: Record<string, number>;
  loading?: boolean;
}

export function AlertsBySeverity({ data, loading }: AlertsBySeverityProps) {
  const chartData = [
    { name: "Low", value: data.low || 0, color: COLORS[0] },
    { name: "Medium", value: data.medium || 0, color: COLORS[1] },
    { name: "High", value: data.high || 0, color: COLORS[2] },
    { name: "Critical", value: data.critical || 0, color: COLORS[3] },
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Alerts by Severity</CardTitle>
      </CardHeader>
      {loading ? (
        <div className="h-52 flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} layout="vertical">
            <XAxis type="number" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} width={60} />
            <Tooltip
              contentStyle={{
                background: "rgba(17,24,39,0.95)",
                border: "1px solid rgba(0,255,200,0.2)",
                borderRadius: "8px",
              }}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
