"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { Button } from "@/components/ui/button";
import { AlertCard } from "@/components/alerts/AlertCard";
import { FilterBar } from "@/components/shared/FilterBar";
import { useAlerts } from "@/hooks/useAlerts";
import { hasPermission } from "@/lib/permissions";
import { useAuthStore } from "@/store/authStore";
import { AlertStatus, Severity } from "@/types";

const SEVERITY_OPTIONS = ["low", "medium", "high", "critical"].map((v) => ({ value: v, label: v }));
const STATUS_OPTIONS = ["open", "investigating", "resolved"].map((v) => ({ value: v, label: v }));

export default function AlertsPage() {
  const { user } = useAuthStore();
  const canUpdate = hasPermission(user?.role, "update_alerts");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({
    severity: "", status: "", source_ip: "", attack_type: "", date_from: "",
  });

  const { alerts, updateStatus } = useAlerts({
    search: search || undefined,
    severity: (filters.severity as Severity) || undefined,
    status: (filters.status as AlertStatus) || undefined,
    source_ip: filters.source_ip || undefined,
    attack_type: filters.attack_type || undefined,
    date_from: filters.date_from ? `${filters.date_from}T00:00:00Z` : undefined,
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <TopBar title="Alert Management" subtitle="Monitor and triage security alerts" />

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        values={filters}
        onChange={(k, v) => setFilters((f) => ({ ...f, [k]: v }))}
        onClear={() => { setSearch(""); setFilters({ severity: "", status: "", source_ip: "", attack_type: "", date_from: "" }); }}
        searchPlaceholder="Search alerts, IPs, types..."
        fields={[
          { key: "severity", label: "Severity", type: "select", options: SEVERITY_OPTIONS },
          { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
          { key: "source_ip", label: "Source IP", type: "text", placeholder: "Source IP" },
          { key: "attack_type", label: "Attack Type", type: "text", placeholder: "Attack type" },
          { key: "date_from", label: "From", type: "date" },
        ]}
      />

      {alerts.isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Loading alerts...</div>
      ) : alerts.isError ? (
        <div className="text-center py-16 text-sentinel-red">Failed to load alerts</div>
      ) : !alerts.data?.length ? (
        <div className="text-center py-16 text-muted-foreground">No alerts found</div>
      ) : (
        <div className="space-y-3">
          {alerts.data.map((alert, i) => (
            <motion.div key={alert.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <div className="relative">
                <AlertCard alert={alert} />
                {canUpdate && alert.status === "open" && (
                  <div className="absolute top-4 right-12 flex gap-1">
                    <Button size="sm" variant="outline" onClick={(e) => { e.preventDefault(); updateStatus.mutate({ id: alert.id, status: "investigating" }); }}>Investigate</Button>
                    <Button size="sm" variant="ghost" onClick={(e) => { e.preventDefault(); updateStatus.mutate({ id: alert.id, status: "resolved" }); }}>Resolve</Button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
