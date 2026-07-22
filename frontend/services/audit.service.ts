import { api } from "./api";

export interface AuditLog {
  id: string;
  action: string;
  user_id?: string;
  username?: string;
  target?: string;
  details: Record<string, unknown>;
  ip_address?: string;
  created_at: string;
}

export const auditService = {
  list: (params?: Record<string, string | number>) =>
    api.get<AuditLog[]>("/audit", { params }),
};
