"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { FileText, Download, Loader2, FileBarChart } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { reportsService, Report, ReportFormat, ReportType } from "@/services/reports.service";
import { incidentsService } from "@/services/incidents.service";
import { formatRelativeTime } from "@/components/dashboard/StatCard";

const REPORT_TYPES: { value: ReportType; label: string }[] = [
  { value: "daily", label: "Daily Report" },
  { value: "weekly", label: "Weekly Report" },
  { value: "incident", label: "Incident Report" },
  { value: "threat_summary", label: "Threat Summary" },
];

export default function ReportsPage() {
  const queryClient = useQueryClient();
  const [reportType, setReportType] = useState<ReportType>("daily");
  const [format, setFormat] = useState<ReportFormat>("pdf");
  const [incidentId, setIncidentId] = useState("");

  const { data: reports, isLoading } = useQuery({
    queryKey: ["reports"],
    queryFn: async () => (await reportsService.list()).data,
  });

  const { data: incidents } = useQuery({
    queryKey: ["incidents"],
    queryFn: async () => (await incidentsService.list()).data,
    enabled: reportType === "incident",
  });

  const generate = useMutation({
    mutationFn: () =>
      reportsService.generate({
        report_type: reportType,
        format,
        incident_id: reportType === "incident" ? incidentId : undefined,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reports"] }),
  });

  const handleDownload = async (report: Report) => {
    const ext = report.format === "pdf" ? "pdf" : "csv";
    const name = `${report.report_type}_${report.id.slice(-6)}.${ext}`;
    await reportsService.download(report.id, name);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <TopBar title="Reports" subtitle="Generate and export security reports" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileBarChart className="w-4 h-4" />
              Generate Report
            </CardTitle>
          </CardHeader>

          <div className="space-y-4">
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider">Report Type</label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {REPORT_TYPES.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setReportType(t.value)}
                    className={`text-xs p-2 rounded-lg border transition-colors ${
                      reportType === t.value
                        ? "border-sentinel-cyan/40 bg-sentinel-cyan/10 text-sentinel-cyan"
                        : "border-sentinel-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider">Format</label>
              <div className="flex gap-2 mt-2">
                {(["pdf", "csv"] as ReportFormat[]).map((f) => (
                  <Button key={f} size="sm" variant={format === f ? "default" : "outline"} onClick={() => setFormat(f)}>
                    {f.toUpperCase()}
                  </Button>
                ))}
              </div>
            </div>

            {reportType === "incident" && (
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Incident</label>
                <select
                  value={incidentId}
                  onChange={(e) => setIncidentId(e.target.value)}
                  className="mt-2 w-full h-10 rounded-lg border border-sentinel-border bg-sentinel-surface/50 px-3 text-sm"
                >
                  <option value="">Select incident...</option>
                  {incidents?.map((inc: any) => (
                    <option key={inc.id} value={inc.id}>{inc.title}</option>
                  ))}
                </select>
              </div>
            )}

            <Button
              className="w-full"
              onClick={() => generate.mutate()}
              disabled={generate.isPending || (reportType === "incident" && !incidentId)}
            >
              {generate.isPending ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
              ) : (
                <><FileText className="w-4 h-4 mr-2" /> Generate Report</>
              )}
            </Button>

            {generate.isError && (
              <p className="text-xs text-sentinel-red">Failed to generate report. Check permissions and data.</p>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Report History</CardTitle>
          </CardHeader>

          {isLoading ? (
            <p className="text-sm text-muted-foreground text-center py-8">Loading reports...</p>
          ) : !reports?.length ? (
            <p className="text-sm text-muted-foreground text-center py-8">No reports generated yet</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-sentinel-border hover:border-sentinel-cyan/20 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-sentinel-cyan shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{report.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge>{report.report_type.replace("_", " ")}</Badge>
                        <span className="text-xs text-muted-foreground">{formatRelativeTime(report.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => handleDownload(report)}>
                    <Download className="w-3.5 h-3.5 mr-1" />
                    {report.format.toUpperCase()}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </motion.div>
  );
}
