"use client";

import { useEffect, useState, useCallback } from "react";

interface DesktopConfig {
  platform: string;
  version: string;
  isDev: boolean;
  frontendUrl: string;
  apiUrl: string;
  wsUrl: string;
  isDesktop: boolean;
}

interface HealthStatus {
  ok: boolean;
  status: number;
  error?: string;
}

export function useDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);
  const [config, setConfig] = useState<DesktopConfig | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.sentinel?.isDesktop) {
      setIsDesktop(true);
      window.sentinel.getConfig().then(setConfig).catch(() => {});
      window.sentinel.checkHealth().then(setHealth).catch(() => {});
    }
  }, []);

  const refreshHealth = useCallback(async () => {
    if (window.sentinel) {
      const result = await window.sentinel.checkHealth();
      setHealth(result);
      return result;
    }
    return null;
  }, []);

  return { isDesktop, config, health, refreshHealth };
}
