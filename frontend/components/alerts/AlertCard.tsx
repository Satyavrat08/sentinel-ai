"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/components/dashboard/StatCard";
import { Alert } from "@/types";
import { cn } from "@/lib/utils";

export function AlertCard({ alert }: { alert: Alert }) {
  return (
    <Link href={`/incidents`}>
      <Card className="hover:border-sentinel-cyan/30 transition-all duration-200 cursor-pointer group">
        <div className="flex items-start gap-4">
          <div className={cn(
            "p-2 rounded-lg",
            alert.severity === "critical" ? "bg-sentinel-red/10 text-sentinel-red" :
            alert.severity === "high" ? "bg-sentinel-orange/10 text-sentinel-orange" :
            "bg-sentinel-cyan/10 text-sentinel-cyan"
          )}>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-sm">{alert.alert_type}</h3>
              <Badge severity={alert.severity}>{alert.severity}</Badge>
              {alert.threat_intel_match && (
                <Badge className="bg-sentinel-red/15 text-sentinel-red border-sentinel-red/30">
                  TI Match
                </Badge>
              )}
            </div>
            <p className="text-xs font-mono text-muted-foreground mt-1">{alert.source_ip}</p>
            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
              <span className="capitalize">{alert.status}</span>
              <span>·</span>
              <span>{alert.detection_rule.replace(/_/g, " ")}</span>
              <span>·</span>
              <span>{formatRelativeTime(alert.created_at)}</span>
            </div>
            {alert.mitre_techniques.length > 0 && (
              <div className="flex gap-1 mt-2 flex-wrap">
                {alert.mitre_techniques.map((t) => (
                  <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-sentinel-purple/10 text-sentinel-purple font-mono">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-sentinel-cyan transition-colors" />
        </div>
      </Card>
    </Link>
  );
}
