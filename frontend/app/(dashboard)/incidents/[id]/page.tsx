"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft, Brain, Shield, Clock, Network, CheckCircle, AlertTriangle, RefreshCw,
} from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { incidentsService } from "@/services/incidents.service";
import { Incident } from "@/types";
import { formatRelativeTime } from "@/components/dashboard/StatCard";

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: incident, isLoading, isError } = useQuery<Incident>({
    queryKey: ["incident", id],
    queryFn: async () => (await incidentsService.getById(id)).data,
    enabled: !!id,
  });

  const reinvestigate = useMutation({
    mutationFn: () => incidentsService.investigate(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["incident", id] }),
  });

  if (isLoading) {
    return <div className="text-center py-16 text-muted-foreground">Loading investigation...</div>;
  }

  if (isError || !incident) {
    return <div className="text-center py-16 text-sentinel-red">Incident not found</div>;
  }

  const riskColor =
    incident.risk_score >= 70 ? "text-sentinel-red" :
    incident.risk_score >= 40 ? "text-sentinel-orange" : "text-sentinel-green";

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-sentinel-cyan mb-4 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to incidents
      </button>

      <TopBar title={incident.title} subtitle={incident.threat_classification} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card glow className="text-center">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Risk Score</p>
          <p className={`text-5xl font-bold font-mono mt-2 ${riskColor}`}>{incident.risk_score}</p>
          <Badge severity={incident.severity as "low" | "medium" | "high" | "critical"} className="mt-2">
            {incident.severity}
          </Badge>
        </Card>
        <Card>
          <div className="flex items-center gap-2 mb-2">
            <Brain className="w-4 h-4 text-sentinel-cyan" />
            <p className="text-xs text-muted-foreground uppercase tracking-wider">AI Verdict</p>
          </div>
          <p className="text-sm font-medium">{incident.final_verdict}</p>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Status</p>
              <p className="text-lg font-semibold capitalize mt-1">{incident.status}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => reinvestigate.mutate()}
              disabled={reinvestigate.isPending}
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${reinvestigate.isPending ? "animate-spin" : ""}`} />
              Re-investigate
            </Button>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Incident Summary
            </CardTitle>
          </CardHeader>
          <p className="text-sm text-muted-foreground leading-relaxed">{incident.incident_summary}</p>
          {incident.ai_analysis?.threat_explanation && (
            <div className="mt-4 p-3 rounded-lg bg-sentinel-cyan/5 border border-sentinel-cyan/10">
              <p className="text-xs text-sentinel-cyan uppercase tracking-wider mb-1">Threat Explanation</p>
              <p className="text-sm">{incident.ai_analysis.threat_explanation}</p>
            </div>
          )}
          {incident.ai_analysis?.root_cause && (
            <div className="mt-3 p-3 rounded-lg bg-sentinel-orange/5 border border-sentinel-orange/10">
              <p className="text-xs text-sentinel-orange uppercase tracking-wider mb-1">Root Cause</p>
              <p className="text-sm">{incident.ai_analysis.root_cause}</p>
            </div>
          )}
          {incident.mitre_mapping.length > 0 && (
            <div className="mt-4">
              <p className="text-xs text-muted-foreground mb-2">MITRE ATT&CK</p>
              <div className="flex flex-wrap gap-1.5">
                {incident.mitre_mapping.map((t) => (
                  <span key={t} className="text-xs px-2 py-1 rounded bg-sentinel-purple/10 text-sentinel-purple font-mono">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-sentinel-green" />
              Recommended Actions
            </CardTitle>
          </CardHeader>
          <ul className="space-y-2">
            {incident.recommended_actions.map((action, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <AlertTriangle className="w-3.5 h-3.5 text-sentinel-orange mt-0.5 shrink-0" />
                {action}
              </li>
            ))}
          </ul>
          {(incident.ai_analysis?.mitigation_steps?.length ?? 0) > 0 && (
            <div className="mt-4 pt-4 border-t border-sentinel-border">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">AI Mitigation Plan</p>
              <div className="space-y-2">
                {incident.ai_analysis!.mitigation_steps!.map((step, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm p-2 rounded-lg bg-black/5 dark:bg-white/5">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium uppercase ${
                      step.priority === "critical" ? "bg-sentinel-red/20 text-sentinel-red" :
                      step.priority === "high" ? "bg-sentinel-orange/20 text-sentinel-orange" :
                      "bg-sentinel-cyan/20 text-sentinel-cyan"
                    }`}>{step.priority}</span>
                    <span className="text-xs text-muted-foreground capitalize">{step.category?.replace(/_/g, " ")}</span>
                    <span className="flex-1">{step.action}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Timeline
            </CardTitle>
          </CardHeader>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {incident.timeline.length === 0 ? (
              <p className="text-sm text-muted-foreground">No timeline events</p>
            ) : (
              incident.timeline.map((event, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-2 h-2 rounded-full bg-sentinel-cyan mt-1.5 shrink-0" />
                  <div>
                    <p className="text-sm">{event.event}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatRelativeTime(event.timestamp)} · {event.source}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Network className="w-4 h-4" />
              Attack Graph
            </CardTitle>
          </CardHeader>
          <div className="relative h-64 rounded-lg bg-sentinel-surface/30 border border-sentinel-border overflow-hidden">
            {incident.attack_graph.nodes.length === 0 ? (
              <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                No graph data
              </div>
            ) : (
              <svg className="w-full h-full">
                {incident.attack_graph.edges.map((edge, i) => {
                  const src = incident.attack_graph.nodes.find((n) => n.id === edge.source);
                  const tgt = incident.attack_graph.nodes.find((n) => n.id === edge.target);
                  if (!src || !tgt) return null;
                  const si = incident.attack_graph.nodes.indexOf(src);
                  const ti = incident.attack_graph.nodes.indexOf(tgt);
                  const x1 = 60 + (si % 3) * 120;
                  const y1 = 40 + Math.floor(si / 3) * 80;
                  const x2 = 60 + (ti % 3) * 120;
                  const y2 = 40 + Math.floor(ti / 3) * 80;
                  return (
                    <line
                      key={i}
                      x1={x1} y1={y1} x2={x2} y2={y2}
                      stroke="rgba(0,255,200,0.2)" strokeWidth="1"
                    />
                  );
                })}
                {incident.attack_graph.nodes.map((node, i) => {
                  const x = 60 + (i % 3) * 120;
                  const y = 40 + Math.floor(i / 3) * 80;
                  const colors: Record<string, string> = {
                    ip: "#ef4444",
                    user: "#8b5cf6",
                    host: "#3b82f6",
                  };
                  return (
                    <g key={node.id}>
                      <circle cx={x} cy={y} r={18} fill={colors[node.type] || "#00ffc8"} fillOpacity={0.2} stroke={colors[node.type] || "#00ffc8"} strokeWidth={1.5} />
                      <text x={x} y={y + 30} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                        {node.label.length > 12 ? node.label.slice(0, 12) + "…" : node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </Card>
      </div>
    </motion.div>
  );
}
