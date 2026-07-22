import { UserRole } from "@/types";

export const PERMISSIONS = {
  view_dashboard: ["admin", "analyst", "viewer"] as UserRole[],
  view_alerts: ["admin", "analyst", "viewer"] as UserRole[],
  update_alerts: ["admin", "analyst"] as UserRole[],
  view_incidents: ["admin", "analyst", "viewer"] as UserRole[],
  execute_response: ["admin"] as UserRole[],
  manage_users: ["admin"] as UserRole[],
  manage_threat_intel: ["admin", "analyst"] as UserRole[],
  generate_reports: ["admin", "analyst"] as UserRole[],
  view_audit_logs: ["admin"] as UserRole[],
};

export function hasPermission(role: UserRole | undefined, permission: keyof typeof PERMISSIONS): boolean {
  if (!role) return false;
  return PERMISSIONS[permission].includes(role);
}

export function canAccessRoute(role: UserRole | undefined, path: string): boolean {
  if (!role) return false;
  if (path.startsWith("/response")) return hasPermission(role, "execute_response");
  if (path.startsWith("/audit")) return hasPermission(role, "view_audit_logs");
  if (path.startsWith("/settings") && role !== "admin") return true; // settings open to all for profile
  return true;
}
