"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { authService } from "@/services/auth.service";
import { refreshAccessToken } from "@/services/api";

const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const CHECK_INTERVAL_MS = 60 * 1000;

export function useSessionTimeout() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    const check = () => {
      const last = Number(localStorage.getItem("last_activity") || Date.now());
      if (Date.now() - last > IDLE_TIMEOUT_MS) {
        authService.logout().catch(() => {});
        logout();
        router.push("/login?reason=timeout");
      }
    };

    const interval = setInterval(check, CHECK_INTERVAL_MS);
    const refreshInterval = setInterval(() => {
      refreshAccessToken().catch(() => {});
    }, 10 * 60 * 1000);

    return () => {
      clearInterval(interval);
      clearInterval(refreshInterval);
    };
  }, [logout, router]);
}
