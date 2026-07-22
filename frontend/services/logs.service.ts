import { api } from "./api";

export const logsService = {
  ingest: (data: Record<string, unknown>) => api.post("/logs/ingest", data),
  list: (params?: Record<string, string>) => api.get("/logs", { params }),
};
