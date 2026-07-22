"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { alertsService } from "@/services/alerts.service";
import { Alert, AlertStatus, Severity } from "@/types";
import { useWebSocket } from "@/hooks/useWebSocket";

export interface AlertFilters {
  search?: string;
  severity?: Severity;
  status?: AlertStatus;
  source_ip?: string;
  attack_type?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
}

export function useAlerts(filters: AlertFilters = {}) {
  const queryClient = useQueryClient();

  const alerts = useQuery<Alert[]>({
    queryKey: ["alerts", filters],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (filters.search) params.search = filters.search;
      if (filters.severity) params.severity = filters.severity;
      if (filters.status) params.status = filters.status;
      if (filters.source_ip) params.source_ip = filters.source_ip;
      if (filters.attack_type) params.attack_type = filters.attack_type;
      if (filters.date_from) params.date_from = filters.date_from;
      if (filters.date_to) params.date_to = filters.date_to;
      if (filters.page) params.page = String(filters.page);
      return (await alertsService.list(params)).data;
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AlertStatus }) =>
      alertsService.update(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["alerts"] }),
  });

  useWebSocket("alerts", () => {
    queryClient.invalidateQueries({ queryKey: ["alerts"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  });

  return { alerts, updateStatus };
}
