import { api } from "./api";

export const alertsService = {
  list: (params?: Record<string, string>) => api.get("/alerts", { params }),
  getById: (id: string) => api.get(`/alerts/${id}`),
  update: (id: string, data: Record<string, string>) => api.patch(`/alerts/${id}`, data),
  getStats: () => api.get("/alerts/stats"),
};
