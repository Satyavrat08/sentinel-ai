"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

const COLORS = ["#00ffc8", "#3b82f6", "#8b5cf6", "#f97316", "#ef4444", "#22c55e", "#eab308", "#ec4899"];

interface AttackTypePieProps {
  data: { name: string; value: number }[];
  loading?: boolean;
}

export function AttackTypePie({ data, loading }: AttackTypePieProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Attack Types</CardTitle>
      </CardHeader>
      {loading ? (
        <div className="h-52 flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
      ) : data.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-muted-foreground text-sm">No data</div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={2}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: "rgba(17,24,39,0.95)",
                border: "1px solid rgba(0,255,200,0.2)",
                borderRadius: "8px",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
          </PieChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
