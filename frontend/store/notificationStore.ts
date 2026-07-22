import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Severity } from "@/types";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  severity: Severity;
  timestamp: string;
  read: boolean;
}

interface NotificationState {
  notifications: AppNotification[];
  muted: boolean;
  playedIds: string[];
  addNotification: (n: Omit<AppNotification, "read"> & { id?: string }) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  toggleMute: () => void;
  hasPlayed: (id: string) => boolean;
  markPlayed: (id: string) => void;
  unreadCount: () => number;
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      notifications: [],
      muted: false,
      playedIds: [],
      addNotification: (n) => {
        const id = n.id || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        set((s) => {
          if (s.notifications.some((x) => x.id === id)) return s;
          return {
            notifications: [{ ...n, id, read: false }, ...s.notifications].slice(0, 50),
          };
        });
      },
      markRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),
      markAllRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        })),
      toggleMute: () => set((s) => ({ muted: !s.muted })),
      hasPlayed: (id) => get().playedIds.includes(id),
      markPlayed: (id) =>
        set((s) => ({
          playedIds: s.playedIds.includes(id) ? s.playedIds : [...s.playedIds, id].slice(-100),
        })),
      unreadCount: () => get().notifications.filter((n) => !n.read).length,
    }),
    {
      name: "sentinel-notifications",
      partialize: (s) => ({ muted: s.muted, notifications: s.notifications.slice(0, 20), playedIds: s.playedIds }),
    }
  )
);
