import { api } from "./api";

export const dashboardService = {
  getOverview: () => api.get("/dashboard/overview"),
  getTimeline: () => api.get("/dashboard/timeline"),
  getThreatMap: () => api.get("/dashboard/threat-map"),
  getIncidentTrend: () => api.get("/dashboard/incident-trend"),
};
