"use client";

import { AuthGuard } from "@/components/layout/AuthGuard";
import { Sidebar } from "@/components/layout/Sidebar";
import { Chatbot } from "@/components/chat/Chatbot";
import { useSessionTimeout } from "@/hooks/useSessionTimeout";
import { MobileNavProvider } from "@/components/layout/MobileNav";
import { NotificationProvider } from "@/components/layout/NotificationProvider";

function DashboardShell({ children }: { children: React.ReactNode }) {
  useSessionTimeout();

  return (
    <NotificationProvider>
      <div className="min-h-screen flex bg-sentinel-bg">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 w-full">
          <div className="flex-1 p-3 sm:p-4 md:p-6 overflow-x-hidden">{children}</div>
        </div>
        <Chatbot />
      </div>
    </NotificationProvider>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <MobileNavProvider>
        <DashboardShell>{children}</DashboardShell>
      </MobileNavProvider>
    </AuthGuard>
  );
}
