"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

const SEVERITY_COLORS: Record<string, string> = {
  low: "#22c55e",
  medium: "#eab308",
  high: "#f97316",
  critical: "#ef4444",
};

interface TopSuspiciousIPsProps {
  data: { ip: string; count: number; severity: string }[];
  loading?: boolean;
}

export function TopSuspiciousIPs({ data, loading }: TopSuspiciousIPsProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Top Suspicious IPs</CardTitle>
      </CardHeader>
      {loading ? (
        <div className="h-52 flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
      ) : data.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-muted-foreground text-sm">No suspicious IPs</div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data}>
            <XAxis dataKey="ip" stroke="#64748b" fontSize={10} tickLine={false} angle={-20} textAnchor="end" height={50} />
            <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{
                background: "rgba(17,24,39,0.95)",
                border: "1px solid rgba(0,255,200,0.2)",
                borderRadius: "8px",
              }}
            />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {data.map((entry, i) => (
                <Cell key={i} fill={SEVERITY_COLORS[entry.severity] || "#00ffc8"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
