"use client";

import { useEffect } from "react";
import { useAlertNotifications } from "@/hooks/useAlertNotifications";
import { useNotificationStore } from "@/store/notificationStore";
import { alertsService } from "@/services/alerts.service";
import { Severity } from "@/types";

/** Loads recent alerts and listens for live WebSocket events app-wide. */
export function NotificationProvider({ children }: { children: React.ReactNode }) {
  useAlertNotifications();

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const { data } = await alertsService.list({ page_size: "10" });
        const addNotification = useNotificationStore.getState().addNotification;
        const existing = useNotificationStore.getState().notifications;

        data.slice(0, 5).forEach((alert) => {
          const already = existing.some((n) => n.id === alert.id);
          if (already) return;
          addNotification({
            id: alert.id,
            title: `${alert.severity.toUpperCase()} Alert`,
            message: `${alert.alert_type} from ${alert.source_ip}`,
            severity: alert.severity as Severity,
            timestamp: alert.created_at,
          });
        });
      } catch {
        // Backend may be offline
      }
    };

    bootstrap();
  }, []);

  return <>{children}</>;
}
