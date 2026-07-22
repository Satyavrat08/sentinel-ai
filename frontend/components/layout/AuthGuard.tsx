"use client";

import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authService } from "@/services/auth.service";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, setAuth } = useAuthStore();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      router.replace("/login");
      return;
    }

    if (user) {
      setChecking(false);
      return;
    }

    authService
      .getMe()
      .then((res) => {
        setAuth(res.data, token);
        setChecking(false);
      })
      .catch(() => {
        localStorage.removeItem("access_token");
        router.replace("/login");
      });
  }, [user, router, setAuth]);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-sentinel-cyan border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Initializing SENTINEL AI...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
