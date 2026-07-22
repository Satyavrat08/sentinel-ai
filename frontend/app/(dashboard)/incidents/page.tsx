"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShieldAlert, ChevronRight, Brain } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FilterBar } from "@/components/shared/FilterBar";
import { incidentsService } from "@/services/incidents.service";
import { Incident } from "@/types";
import { formatRelativeTime } from "@/components/dashboard/StatCard";

const SEVERITY_OPTIONS = ["low", "medium", "high", "critical"].map((v) => ({ value: v, label: v }));
const STATUS_OPTIONS = ["open", "investigating", "resolved", "closed"].map((v) => ({ value: v, label: v }));

export default function IncidentsPage() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({ severity: "", status: "", date_from: "" });

  const { data: incidents, isLoading, isError } = useQuery<Incident[]>({
    queryKey: ["incidents", search, filters],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (filters.severity) params.severity = filters.severity;
      if (filters.status) params.status = filters.status;
      if (filters.date_from) params.date_from = `${filters.date_from}T00:00:00Z`;
      return (await incidentsService.list(params)).data;
    },
    refetchInterval: 30_000,
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <TopBar title="Incident Investigation" subtitle="AI-powered threat analysis and response" />

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        values={filters}
        onChange={(k, v) => setFilters((f) => ({ ...f, [k]: v }))}
        onClear={() => { setSearch(""); setFilters({ severity: "", status: "", date_from: "" }); }}
        searchPlaceholder="Search incidents..."
        fields={[
          { key: "severity", label: "Severity", type: "select", options: SEVERITY_OPTIONS },
          { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
          { key: "date_from", label: "From", type: "date" },
        ]}
      />

      {isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Loading incidents...</div>
      ) : isError ? (
        <div className="text-center py-16 text-sentinel-red">Failed to load incidents</div>
      ) : !incidents?.length ? (
        <div className="text-center py-16 text-muted-foreground">No incidents found</div>
      ) : (
        <div className="space-y-3">
          {incidents.map((incident, i) => (
            <motion.div key={incident.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Link href={`/incidents/${incident.id}`}>
                <Card className="hover:border-sentinel-cyan/30 transition-all group cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-sentinel-purple/10">
                      <ShieldAlert className="w-5 h-5 text-sentinel-purple" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold">{incident.title}</h3>
                        <Badge severity={incident.severity as "low" | "medium" | "high" | "critical"}>{incident.severity}</Badge>
                        <span className="text-xs text-muted-foreground capitalize">{incident.status}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{incident.incident_summary}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Brain className="w-3 h-3" />Risk: <span className="text-sentinel-cyan font-mono font-bold">{incident.risk_score}</span></span>
                        <span>{incident.threat_classification}</span>
                        <span>{formatRelativeTime(incident.created_at)}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-sentinel-cyan" />
                  </div>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
