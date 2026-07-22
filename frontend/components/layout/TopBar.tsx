"use client";

import { Download, Menu } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { DesktopStatus } from "@/components/layout/DesktopStatus";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { useMobileNav } from "@/components/layout/MobileNav";

interface TopBarProps {
  title: string;
  subtitle?: string;
  onExportPdf?: () => void;
  exportLoading?: boolean;
  showSearch?: boolean;
}

export function TopBar({ title, subtitle, onExportPdf, exportLoading, showSearch = true }: TopBarProps) {
  const { user } = useAuthStore();
  const { toggleSidebar } = useMobileNav();

  return (
    <header className="flex flex-col gap-4 mb-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl lg:text-2xl font-bold tracking-tight truncate">{title}</h1>
            {subtitle && <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 line-clamp-2">{subtitle}</p>}
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap justify-end">
          {onExportPdf && (
            <button
              onClick={onExportPdf}
              disabled={exportLoading}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-sentinel-border hover:bg-white/5 transition-colors disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              {exportLoading ? "Exporting..." : "Export PDF"}
            </button>
          )}
          <ThemeToggle />
          <NotificationBell />
          <DesktopStatus />
          <div className="hidden xs:flex items-center gap-2 px-2 sm:px-3 py-1.5 rounded-lg bg-sentinel-cyan/10 border border-sentinel-cyan/20">
            <span className="w-2 h-2 rounded-full bg-sentinel-green animate-pulse" />
            <span className="text-[10px] sm:text-xs text-sentinel-cyan font-medium">{user?.role?.toUpperCase()}</span>
          </div>
        </div>
      </div>
      {showSearch && (
        <GlobalSearch className="w-full sm:w-auto" />
      )}
    </header>
  );
}
