"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { Card } from "@/components/ui/card";
import { auditService } from "@/services/audit.service";
import { FilterBar } from "@/components/shared/FilterBar";
import { formatRelativeTime } from "@/components/dashboard/StatCard";

const ACTION_OPTIONS = [
  { value: "login", label: "Login" },
  { value: "logout", label: "Logout" },
  { value: "login_failed", label: "Login Failed" },
  { value: "user_created", label: "User Created" },
  { value: "user_role_changed", label: "Role Changed" },
  { value: "response_action", label: "Response Action" },
  { value: "report_generated", label: "Report Generated" },
  { value: "mfa_enabled", label: "MFA Enabled" },
];

export default function AuditPage() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({ action: "", date_from: "" });

  const { data: logs, isLoading } = useQuery({
    queryKey: ["audit", search, filters],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (filters.action) params.action = filters.action;
      return (await auditService.list(params)).data;
    },
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <TopBar title="Audit Logs" subtitle="Security and administrative activity trail" />

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        values={filters}
        onChange={(k, v) => setFilters((f) => ({ ...f, [k]: v }))}
        onClear={() => { setSearch(""); setFilters({ action: "", date_from: "" }); }}
        searchPlaceholder="Search user, action, target..."
        fields={[
          { key: "action", label: "Action", type: "select", options: ACTION_OPTIONS },
        ]}
      />

      {isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Loading audit logs...</div>
      ) : !logs?.length ? (
        <div className="text-center py-16 text-muted-foreground">No audit entries found</div>
      ) : (
        <div className="space-y-2">
          {logs.map((log) => (
            <Card key={log.id} className="py-3 px-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-sm">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-sentinel-cyan/10 text-sentinel-cyan capitalize shrink-0">
                  {log.action.replace(/_/g, " ")}
                </span>
                <span className="font-medium">{log.username || log.user_id || "system"}</span>
                {log.target && <span className="text-muted-foreground">→ {log.target}</span>}
                {log.ip_address && <span className="text-xs font-mono text-muted-foreground">{log.ip_address}</span>}
                <span className="sm:ml-auto text-xs text-muted-foreground">{formatRelativeTime(log.created_at)}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </motion.div>
  );
}
