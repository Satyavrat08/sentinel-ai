"use client";

import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/components/dashboard/StatCard";
import { DashboardOverview, Severity } from "@/types";

interface LiveAlertFeedProps {
  alerts: DashboardOverview["live_alert_feed"];
  loading?: boolean;
}

const severityBorder: Record<Severity, string> = {
  critical: "border-l-sentinel-red",
  high: "border-l-sentinel-orange",
  medium: "border-l-sentinel-yellow",
  low: "border-l-sentinel-cyan",
};

export function LiveAlertFeed({ alerts, loading }: LiveAlertFeedProps) {
  return (
    <Card className="h-full min-h-[320px] flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-base">Live Alert Feed</CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">Real-time security events</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs text-sentinel-green">
          <span className="w-2 h-2 rounded-full bg-sentinel-green animate-pulse" />
          Live
        </span>
      </CardHeader>
      <div className="flex-1 overflow-y-auto max-h-[280px] space-y-2 px-1 pb-2">
        {loading ? (
          <p className="text-sm text-muted-foreground text-center py-8">Loading alerts...</p>
        ) : alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No alerts yet</p>
        ) : (
          <AnimatePresence mode="popLayout">
            {alerts.map((alert, i) => (
              <motion.div
                key={alert.id}
                layout
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Link
                  href="/alerts"
                  className={`flex items-start gap-3 p-3 rounded-lg border-l-2 bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/[0.04] dark:hover:bg-white/[0.04] transition-all duration-200 group ${severityBorder[alert.severity]}`}
                >
                  <div className={`p-1.5 rounded shrink-0 ${
                    alert.severity === "critical" ? "bg-sentinel-red/15 text-sentinel-red" :
                    alert.severity === "high" ? "bg-sentinel-orange/15 text-sentinel-orange" :
                    "bg-sentinel-cyan/15 text-sentinel-cyan"
                  }`}>
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">{alert.alert_type}</span>
                      <Badge severity={alert.severity} className="text-[10px] shrink-0">{alert.severity}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">{alert.source_ip}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{formatRelativeTime(alert.timestamp)}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-1" />
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </Card>
  );
}
