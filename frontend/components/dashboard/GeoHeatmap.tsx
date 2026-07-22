"use client";

import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { ThreatMapPoint } from "@/types";

interface GeoHeatmapProps {
  data: ThreatMapPoint[];
  loading?: boolean;
}

export function GeoHeatmap({ data, loading }: GeoHeatmapProps) {
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <Card className="h-full min-h-[280px]">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Threat Heatmap</CardTitle>
        <p className="text-xs text-muted-foreground">Geographic distribution of threats (24h)</p>
      </CardHeader>
      {loading ? (
        <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
      ) : data.length === 0 ? (
        <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No geo data</div>
      ) : (
        <div className="relative h-[220px] rounded-lg overflow-hidden bg-gradient-to-b from-sentinel-surface/50 to-sentinel-bg border border-sentinel-border mx-1">
          <div className="absolute inset-0 opacity-30" style={{
            backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 24px, rgba(100,116,139,0.08) 24px, rgba(100,116,139,0.08) 25px), repeating-linear-gradient(90deg, transparent, transparent 24px, rgba(100,116,139,0.08) 24px, rgba(100,116,139,0.08) 25px)",
          }} />
          {data.map((point, i) => {
            const x = ((point.lon + 180) / 360) * 100;
            const y = ((90 - point.lat) / 180) * 100;
            const intensity = point.count / maxCount;
            const size = 10 + intensity * 28;
            const isThreat = point.threat_matches > 0;
            return (
              <div
                key={i}
                className="absolute rounded-full transform -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-125 cursor-default"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  width: size,
                  height: size,
                  background: isThreat
                    ? `radial-gradient(circle, rgba(239,68,68,${0.5 + intensity * 0.4}) 0%, transparent 70%)`
                    : `radial-gradient(circle, rgba(0,255,200,${0.4 + intensity * 0.3}) 0%, transparent 70%)`,
                }}
                title={`${point.country}: ${point.count} events${isThreat ? ` (${point.threat_matches} TI matches)` : ""}`}
              />
            );
          })}
          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-muted-foreground">
            <span>{data.length} geo points</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sentinel-cyan" /> Normal</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sentinel-red" /> TI Match</span>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
