"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

interface ThreatDistributionProps {
  data: { name: string; count: number }[];
  loading?: boolean;
}

export function ThreatDistribution({ data, loading }: ThreatDistributionProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Threat Distribution</CardTitle>
      </CardHeader>
      {loading ? (
        <div className="h-52 flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
      ) : data.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-muted-foreground text-sm">No threats classified</div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data}>
            <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} angle={-15} textAnchor="end" height={60} />
            <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{
                background: "rgba(17,24,39,0.95)",
                border: "1px solid rgba(0,255,200,0.2)",
                borderRadius: "8px",
              }}
            />
            <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
