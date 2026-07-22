"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { dashboardService } from "@/services/dashboard.service";
import { useWebSocket } from "@/hooks/useWebSocket";
import { DashboardOverview, TimelinePoint, ThreatMapPoint } from "@/types";

export function useDashboard() {
  const queryClient = useQueryClient();

  const overview = useQuery<DashboardOverview>({
    queryKey: ["dashboard", "overview"],
    queryFn: async () => (await dashboardService.getOverview()).data,
    refetchInterval: 30_000,
  });

  const timeline = useQuery<TimelinePoint[]>({
    queryKey: ["dashboard", "timeline"],
    queryFn: async () => (await dashboardService.getTimeline()).data,
    refetchInterval: 60_000,
  });

  const threatMap = useQuery<ThreatMapPoint[]>({
    queryKey: ["dashboard", "threat-map"],
    queryFn: async () => (await dashboardService.getThreatMap()).data,
    refetchInterval: 60_000,
  });

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["alerts"] });
  }, [queryClient]);

  useWebSocket("dashboard", (msg) => {
    if (msg.type === "dashboard.metrics" || msg.type === "incident.created" || msg.type === "alert.created") {
      refresh();
    }
  });

  useWebSocket("alerts", (msg) => {
    if (msg.type === "alert.created" || msg.type === "alert.updated") {
      refresh();
    }
  });

  return { overview, timeline, threatMap, refresh };
}
