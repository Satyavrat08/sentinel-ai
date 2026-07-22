import { api } from "./api";
import { getApiBaseUrl } from "@/lib/api-config";

export type ReportType = "incident" | "daily" | "weekly" | "threat_summary";
export type ReportFormat = "pdf" | "csv";

export interface Report {
  id: string;
  report_type: ReportType;
  title: string;
  generated_by: string;
  format: ReportFormat;
  file_path?: string;
  created_at: string;
  content: Record<string, unknown>;
}

export const reportsService = {
  generate: (data: {
    report_type: ReportType;
    format?: ReportFormat;
    incident_id?: string;
    date_range_start?: string;
    date_range_end?: string;
  }) => api.post<Report>("/reports/generate", data),

  list: () => api.get<Report[]>("/reports"),

  downloadUrl: (id: string) => `${getApiBaseUrl()}/reports/${id}/download`,

  download: async (id: string, filename: string) => {
    const response = await api.get(`/reports/${id}/download`, { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
