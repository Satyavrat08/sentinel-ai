"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, AlertTriangle } from "lucide-react";
import { useNotificationStore } from "@/store/notificationStore";
import { playAlertSound } from "@/components/layout/NotificationBell";

export function ToastContainer() {
  const notifications = useNotificationStore((s) => s.notifications);
  const muted = useNotificationStore((s) => s.muted);
  const hasPlayed = useNotificationStore((s) => s.hasPlayed);
  const markPlayed = useNotificationStore((s) => s.markPlayed);
  const markRead = useNotificationStore((s) => s.markRead);

  const latest = notifications[0];

  useEffect(() => {
    if (!latest || latest.read) return;
    if ((latest.severity === "critical" || latest.severity === "high") && !muted && !hasPlayed(latest.id)) {
      playAlertSound();
      markPlayed(latest.id);
    }
    const timer = setTimeout(() => markRead(latest.id), 6000);
    return () => clearTimeout(timer);
  }, [latest, muted, hasPlayed, markPlayed, markRead]);

  if (!latest || latest.read) return null;

  return (
    <AnimatePresence>
      <motion.div
        key={latest.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="fixed bottom-20 left-4 z-[90] w-[min(24rem,calc(100vw-2rem))] pointer-events-auto sm:bottom-24"
      >
        <div
          className={`glass-card p-4 border-l-4 shadow-2xl ${
            latest.severity === "critical"
              ? "border-l-sentinel-red"
              : latest.severity === "high"
              ? "border-l-sentinel-orange"
              : "border-l-sentinel-cyan"
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                latest.severity === "critical" ? "text-sentinel-red" : "text-sentinel-orange"
              }`}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">{latest.title}</p>
              <p className="text-xs text-muted-foreground mt-1">{latest.message}</p>
            </div>
            <button
              type="button"
              onClick={() => markRead(latest.id)}
              className="p-1 rounded hover:bg-white/10"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
