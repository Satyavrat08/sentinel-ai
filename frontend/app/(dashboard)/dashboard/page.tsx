"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Activity, Shield, Zap } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { StatCard } from "@/components/dashboard/StatCard";
import { AttackTimeline } from "@/components/dashboard/AttackTimeline";
import { AlertsBySeverity } from "@/components/dashboard/AlertsBySeverity";
import { AttackTypePie } from "@/components/dashboard/AttackTypePie";
import { TopSuspiciousIPs } from "@/components/dashboard/TopSuspiciousIPs";
import { ThreatDistribution } from "@/components/dashboard/ThreatDistribution";
import { GeoHeatmap } from "@/components/dashboard/GeoHeatmap";
import { LiveAlertFeed } from "@/components/dashboard/LiveAlertFeed";
import { IncidentTrend } from "@/components/dashboard/IncidentTrend";
import { useDashboard } from "@/hooks/useDashboard";
import { reportsService } from "@/services/reports.service";

export default function DashboardPage() {
  const { overview, timeline, threatMap } = useDashboard();
  const [exporting, setExporting] = useState(false);

  const incidentTrend = useQuery({
    queryKey: ["dashboard", "incident-trend"],
    queryFn: async () => (await import("@/services/dashboard.service")).dashboardService.getIncidentTrend().then((r) => r.data),
    refetchInterval: 60_000,
  });

  const data = overview.data;

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const { data: report } = await reportsService.generate({
        report_type: "daily",
        format: "pdf",
      });
      await reportsService.download(report.id, `sentinel-dashboard-${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch {
      alert("Failed to export dashboard PDF. Ensure backend is running.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className="space-y-4">
      <TopBar
        title="SOC Command Center"
        subtitle="Real-time threat monitoring and incident response"
        onExportPdf={handleExportPdf}
        exportLoading={exporting}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard title="Total Alerts" value={data?.total_alerts ?? 0} icon={AlertTriangle} accent="cyan" loading={overview.isLoading} />
        <StatCard title="Critical Incidents" value={data?.critical_incidents ?? 0} icon={Shield} accent="red" loading={overview.isLoading} />
        <StatCard title="Threat Score" value={data?.threat_score ?? 0} icon={Activity} accent="orange" trend="Avg risk across open incidents" loading={overview.isLoading} />
        <StatCard title="Active Attacks" value={data?.active_attacks ?? 0} icon={Zap} accent="purple" trend="Last 24 hours" loading={overview.isLoading} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        <div className="xl:col-span-2">
          <AttackTimeline data={timeline.data ?? []} loading={timeline.isLoading} />
        </div>
        <LiveAlertFeed alerts={data?.live_alert_feed ?? []} loading={overview.isLoading} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <AlertsBySeverity data={data?.alerts_by_severity ?? { low: 0, medium: 0, high: 0, critical: 0 }} loading={overview.isLoading} />
        <AttackTypePie data={data?.attack_types ?? []} loading={overview.isLoading} />
        <ThreatDistribution data={data?.threat_distribution ?? []} loading={overview.isLoading} />
        <IncidentTrend data={incidentTrend.data ?? []} loading={incidentTrend.isLoading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <TopSuspiciousIPs data={data?.top_suspicious_ips ?? []} loading={overview.isLoading} />
        <GeoHeatmap data={threatMap.data ?? []} loading={threatMap.isLoading} />
      </div>
    </motion.div>
  );
}
