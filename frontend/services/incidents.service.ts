import { api } from "./api";

export const incidentsService = {
  list: (params?: Record<string, string>) => api.get("/incidents", { params }),
  getById: (id: string) => api.get(`/incidents/${id}`),
  investigate: (id: string) => api.post(`/incidents/${id}/investigate`),
};
