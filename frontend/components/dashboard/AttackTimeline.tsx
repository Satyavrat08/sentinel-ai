"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { TimelinePoint } from "@/types";

interface AttackTimelineProps {
  data: TimelinePoint[];
  loading?: boolean;
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-sentinel-border bg-sentinel-surface/95 backdrop-blur px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="capitalize">
          {p.name}: <span className="font-mono font-bold">{p.value}</span>
        </p>
      ))}
    </div>
  );
};

export function AttackTimeline({ data, loading }: AttackTimelineProps) {
  const chartData = data.map((d) => ({
    ...d,
    label: d.hour.split(" ")[1] || d.hour.slice(11, 16) || d.hour,
  }));

  return (
    <Card className="h-full min-h-[320px]">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Attack Timeline (24h)</CardTitle>
        <p className="text-xs text-muted-foreground">Events by severity over the last 24 hours</p>
      </CardHeader>
      {loading ? (
        <div className="h-[280px] flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
      ) : chartData.length === 0 ? (
        <div className="h-[280px] flex items-center justify-center text-muted-foreground text-sm">No attack data yet</div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00ffc8" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#00ffc8" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="criticalGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.15)" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="#64748b"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              label={{ value: "Hour (UTC)", position: "insideBottom", offset: -2, fontSize: 10, fill: "#64748b" }}
            />
            <YAxis
              stroke="#64748b"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              label={{ value: "Events", angle: -90, position: "insideLeft", fontSize: 10, fill: "#64748b" }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
              formatter={(value) => <span className="text-muted-foreground capitalize">{value}</span>}
            />
            <Area type="monotone" dataKey="total" name="total" stroke="#00ffc8" fill="url(#totalGrad)" strokeWidth={2} />
            <Area type="monotone" dataKey="critical" name="critical" stroke="#ef4444" fill="url(#criticalGrad)" strokeWidth={1.5} />
            <Line type="monotone" dataKey="high" name="high" stroke="#f97316" strokeWidth={1.5} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
