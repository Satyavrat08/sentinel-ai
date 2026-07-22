"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Bell,
  ShieldAlert,
  ScrollText,
  Target,
  BarChart3,
  Zap,
  Settings,
  LogOut,
  ClipboardList,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { hasPermission } from "@/lib/permissions";
import { authService } from "@/services/auth.service";
import { useMobileNav } from "@/components/layout/MobileNav";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "view_dashboard" as const },
  { href: "/alerts", label: "Alerts", icon: Bell, permission: "view_alerts" as const },
  { href: "/incidents", label: "Incidents", icon: ShieldAlert, permission: "view_incidents" as const },
  { href: "/logs", label: "Logs", icon: ScrollText, permission: "view_dashboard" as const },
  { href: "/threat-intel", label: "Threat Intel", icon: Target, permission: "view_dashboard" as const },
  { href: "/reports", label: "Reports", icon: BarChart3, permission: "generate_reports" as const },
  { href: "/response", label: "Response", icon: Zap, permission: "execute_response" as const },
  { href: "/audit", label: "Audit Logs", icon: ClipboardList, permission: "view_audit_logs" as const },
  { href: "/settings", label: "Settings", icon: Settings, permission: "view_dashboard" as const },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const { sidebarOpen, closeSidebar } = useMobileNav();

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // proceed
    }
    logout();
    router.push("/login");
  };

  const visibleItems = navItems.filter((item) => hasPermission(user?.role, item.permission));

  const navContent = (
    <>
      <div className="p-4 sm:p-5 border-b border-sentinel-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sentinel-cyan/20 flex items-center justify-center">
            <ShieldAlert className="w-4 h-4 text-sentinel-cyan" />
          </div>
          <div>
            <h1 className="font-bold text-sm neon-text tracking-wide">SENTINEL AI</h1>
            <p className="text-[10px] text-muted-foreground">SOC Command Center</p>
          </div>
        </div>
        <button onClick={closeSidebar} className="lg:hidden p-1.5 rounded-lg hover:bg-white/5" aria-label="Close menu">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {visibleItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={closeSidebar}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200",
                active
                  ? "bg-sentinel-cyan/10 text-sentinel-cyan border border-sentinel-cyan/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sentinel-border">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-sentinel-purple/20 flex items-center justify-center text-xs font-bold text-sentinel-purple">
            {user?.username?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.username || "User"}</p>
            <p className="text-xs text-muted-foreground capitalize">{user?.role || "..."}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-muted-foreground hover:text-sentinel-red hover:bg-sentinel-red/10 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 min-h-screen flex-col border-r border-sentinel-border bg-sentinel-surface/40 backdrop-blur-xl shrink-0">
        {navContent}
      </aside>

      {/* Mobile drawer overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeSidebar} />
          <aside className="absolute left-0 top-0 bottom-0 w-[min(280px,85vw)] flex flex-col bg-sentinel-surface border-r border-sentinel-border shadow-2xl animate-fade-in">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
