"use client";

import { useWebSocket } from "@/hooks/useWebSocket";
import { useNotificationStore } from "@/store/notificationStore";
import { Severity } from "@/types";

export function useAlertNotifications() {
  const addNotification = useNotificationStore((s) => s.addNotification);

  useWebSocket("alerts", (msg) => {
    if ((msg.type === "alert.created" || msg.type === "alert.updated") && msg.data) {
      const alert = msg.data as {
        id?: string;
        alert_type?: string;
        source_ip?: string;
        severity?: Severity;
        created_at?: string;
      };
      addNotification({
        id: alert.id,
        title: `${(alert.severity || "new").toUpperCase()} Alert`,
        message: `${alert.alert_type || "Security alert"} from ${alert.source_ip || "unknown IP"}`,
        severity: (alert.severity as Severity) || "medium",
        timestamp: alert.created_at || new Date().toISOString(),
      });
    }
  });
}
