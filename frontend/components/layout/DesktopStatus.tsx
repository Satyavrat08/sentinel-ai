"use client";

import { Monitor, Wifi, WifiOff } from "lucide-react";
import { useDesktop } from "@/hooks/useDesktop";

export function DesktopStatus() {
  const { isDesktop, health, config } = useDesktop();

  if (!isDesktop) return null;

  return (
    <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-sentinel-purple/10 border border-sentinel-purple/20">
      <Monitor className="w-3.5 h-3.5 text-sentinel-purple" />
      <span className="text-xs text-sentinel-purple font-medium">Desktop</span>
      {health && (
        <>
          <span className="text-sentinel-border">|</span>
          {health.ok ? (
            <span className="flex items-center gap-1 text-xs text-sentinel-green">
              <Wifi className="w-3 h-3" />
              API Online
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs text-sentinel-red" title={health.error}>
              <WifiOff className="w-3 h-3" />
              API Offline
            </span>
          )}
        </>
      )}
      {config?.version && (
        <span className="text-[10px] text-muted-foreground ml-1">v{config.version}</span>
      )}
    </div>
  );
}
