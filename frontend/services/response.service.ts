import { api } from "./api";

export interface ResponseLog {
  id: string;
  action_type: string;
  target: string;
  executed_by: string;
  status: "success" | "failed";
  details: Record<string, unknown>;
  created_at: string;
}

export interface BlockedIP {
  ip_address: string;
  reason: string;
  blocked_at: string;
  duration_hours: number;
}

export const responseService = {
  blockIp: (data: { ip_address: string; reason?: string; duration_hours?: number }) =>
    api.post<ResponseLog>("/response/block-ip", data),

  disableUser: (data: { username: string; reason?: string }) =>
    api.post<ResponseLog>("/response/disable-user", data),

  sendAlert: (data: { subject: string; message: string; recipients?: string[] }) =>
    api.post<ResponseLog>("/response/send-alert", data),

  getLogs: () => api.get<ResponseLog[]>("/response/logs"),

  getBlockedIps: () => api.get<BlockedIP[]>("/response/blocked-ips"),

  getEmailConfig: () =>
    api.get<{ configured: boolean; smtp_host: string; smtp_port: number; smtp_user: string; smtp_from: string; simulation_mode: boolean }>(
      "/response/email-config"
    ),
};
