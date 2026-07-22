"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Target } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/services/api";

interface IOC {
  id: string;
  ioc_type: string;
  ioc_value: string;
  threat_type: string;
  severity: string;
  source_feed: string;
  description: string;
}

export default function ThreatIntelPage() {
  const { data: iocs, isLoading } = useQuery<IOC[]>({
    queryKey: ["threat-intel"],
    queryFn: async () => (await api.get("/threat-intel")).data,
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <TopBar title="Threat Intelligence" subtitle="Known malicious IOCs and threat feeds" />
      {isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Loading IOCs...</div>
      ) : !iocs?.length ? (
        <div className="text-center py-16 text-muted-foreground">No IOCs in database</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {iocs.map((ioc) => (
            <Card key={ioc.id}>
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-sentinel-red/10">
                  <Target className="w-4 h-4 text-sentinel-red" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-medium">{ioc.ioc_value}</span>
                    <Badge severity={ioc.severity as "low" | "medium" | "high" | "critical"}>{ioc.severity}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{ioc.threat_type}</p>
                  <div className="flex gap-2 mt-2 text-xs text-muted-foreground">
                    <span className="uppercase">{ioc.ioc_type}</span>
                    <span>·</span>
                    <span>{ioc.source_feed}</span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </motion.div>
  );
}
