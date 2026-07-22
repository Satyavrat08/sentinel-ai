"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Volume2, VolumeX, Check } from "lucide-react";
import { DropdownPortal } from "@/components/layout/DropdownPortal";
import { useNotificationStore } from "@/store/notificationStore";
import { formatRelativeTime } from "@/components/dashboard/StatCard";

function playAlertSound() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    // Audio not available
  }
}

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { notifications, muted, toggleMute, markRead, markAllRead, unreadCount } = useNotificationStore();
  const count = unreadCount();

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wrapperRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleNotificationClick = (id: string) => {
    markRead(id);
    setOpen(false);
    router.push("/alerts");
  };

  return (
    <div ref={wrapperRef} className="relative z-[200]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
        aria-label="Notifications"
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Bell className="w-5 h-5 text-muted-foreground" />
        {count > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold bg-sentinel-red text-white rounded-full pointer-events-none">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      <DropdownPortal open={open} anchorRef={wrapperRef} align="right">
        <div
          id="notification-dropdown-portal"
          className="w-[min(20rem,calc(100vw-2rem))] sm:w-80 max-h-96 overflow-hidden rounded-xl border border-sentinel-border bg-[#111827] shadow-2xl text-foreground"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-sentinel-border">
            <span className="text-sm font-semibold">
              Notifications {count > 0 && <span className="text-sentinel-cyan">({count})</span>}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); toggleMute(); }}
                className="p-1.5 rounded hover:bg-white/10"
                title={muted ? "Unmute" : "Mute sounds"}
              >
                {muted ? <VolumeX className="w-4 h-4 text-muted-foreground" /> : <Volume2 className="w-4 h-4 text-sentinel-cyan" />}
              </button>
              {count > 0 && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); markAllRead(); }}
                  className="p-1.5 rounded hover:bg-white/10"
                  title="Mark all read"
                >
                  <Check className="w-4 h-4 text-muted-foreground" />
                </button>
              )}
            </div>
          </div>
          <div className="overflow-y-auto max-h-72">
            {notifications.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8 px-4">
                No notifications yet. Alerts will appear here when detected.
              </p>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleNotificationClick(n.id)}
                  className={`w-full text-left px-4 py-3 border-b border-sentinel-border/50 hover:bg-white/10 transition-colors ${
                    !n.read ? "bg-sentinel-cyan/10" : ""
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        n.severity === "critical"
                          ? "bg-sentinel-red"
                          : n.severity === "high"
                          ? "bg-sentinel-orange"
                          : "bg-sentinel-cyan"
                      }`}
                    />
                    <span className="text-sm font-medium truncate">{n.title}</span>
                    {!n.read && <span className="text-[10px] text-sentinel-cyan ml-auto shrink-0">NEW</span>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{n.message}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">{formatRelativeTime(n.timestamp)}</p>
                </button>
              ))
            )}
          </div>
        </div>
      </DropdownPortal>
    </div>
  );
}

export { playAlertSound };
