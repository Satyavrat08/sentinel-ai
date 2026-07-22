"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Wifi, Copy, CheckCircle, Smartphone, Monitor, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getNetworkAccessInfo } from "@/lib/api-config";
import { systemService } from "@/services/system.service";

export function NetworkAccessCard() {
  const [info, setInfo] = useState<ReturnType<typeof getNetworkAccessInfo> | null>(null);
  const [copied, setCopied] = useState(false);

  const { data: serverInfo } = useQuery({
    queryKey: ["network-info"],
    queryFn: async () => (await systemService.getNetworkInfo()).data,
    staleTime: 60_000,
  });

  useEffect(() => {
    setInfo(getNetworkAccessInfo());
  }, []);

  if (!info) {
    return (
      <Card className="md:col-span-2">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
          <Wifi className="w-4 h-4" /> Network Access
        </h3>
        <p className="text-sm text-muted-foreground">Loading network information...</p>
      </Card>
    );
  }

  const shareUrl = info.isLocalhost && serverInfo?.frontend_url
    ? serverInfo.frontend_url
    : info.frontendUrl;

  const copyUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <Card className="md:col-span-2">
      <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
        <Wifi className="w-4 h-4" /> Network Access (All Devices)
      </h3>

      <div className="space-y-4 text-sm">
        <p className="text-muted-foreground">
          {info.envConfigured
            ? "Production mode: API URLs are configured via environment variables."
            : "Other phones, tablets, and computers cannot use localhost. They must use your PC's network IP on the same WiFi."}
        </p>

        {serverInfo?.lan_ip && (
          <div className="p-4 rounded-lg bg-sentinel-green/10 border border-sentinel-green/20">
            <p className="font-medium text-sentinel-green flex items-center gap-2 mb-2">
              <Smartphone className="w-4 h-4" /> Open on any device (same WiFi):
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <code className="flex-1 p-3 rounded-lg bg-black/5 dark:bg-white/5 font-mono text-base break-all">
                {shareUrl}
              </code>
              <div className="flex gap-2 shrink-0">
                <Button size="sm" variant="outline" onClick={copyUrl}>
                  {copied ? <><CheckCircle className="w-4 h-4 mr-1" /> Copied</> : <><Copy className="w-4 h-4 mr-1" /> Copy</>}
                </Button>
                {shareUrl && (
                  <a href={shareUrl} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline">
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </a>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              PC IP: <span className="font-mono text-sentinel-cyan">{serverInfo.lan_ip}</span>
              {" · "}API and WebSocket URLs are detected automatically by the browser.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-black/5 dark:bg-white/5">
            <p className="font-medium flex items-center gap-1 mb-1"><Monitor className="w-3.5 h-3.5" /> This PC only</p>
            <code>http://localhost:3000</code>
          </div>
          <div className="p-3 rounded-lg bg-black/5 dark:bg-white/5">
            <p className="font-medium flex items-center gap-1 mb-1"><Smartphone className="w-3.5 h-3.5" /> All other devices</p>
            <code>{serverInfo?.frontend_url || "http://YOUR-PC-IP:3000"}</code>
          </div>
        </div>

        <div className="text-xs text-muted-foreground space-y-1">
          <p><strong>Quick start:</strong> Run <code className="text-sentinel-cyan">powershell scripts\start-network.ps1</code></p>
          <p><strong>Requirements:</strong> Same WiFi · Ports 3000 &amp; 8000 open in firewall</p>
          {!info.isLocalhost && (
            <p className="text-sentinel-green flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> You are currently using network mode ({info.hostname})
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
