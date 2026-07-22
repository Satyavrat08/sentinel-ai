"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useThemeStore } from "@/store/themeStore";

export function ThemeSwitch() {
  const { theme, setTheme } = useThemeStore();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium">Color theme</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Switch between light and dark mode for the entire dashboard
          </p>
        </div>
        <span className="text-xs font-medium px-2 py-1 rounded-md bg-black/5 dark:bg-white/10 capitalize shrink-0">
          {theme}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-black/5 dark:bg-white/5 border border-sentinel-border">
        <button
          type="button"
          onClick={() => setTheme("light")}
          className={cn(
            "flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all",
            theme === "light"
              ? "bg-white dark:bg-sentinel-surface text-foreground shadow-md border border-sentinel-border"
              : "text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5"
          )}
          aria-pressed={theme === "light"}
        >
          <Sun className="w-4 h-4 text-sentinel-yellow" />
          Light
        </button>
        <button
          type="button"
          onClick={() => setTheme("dark")}
          className={cn(
            "flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all",
            theme === "dark"
              ? "bg-sentinel-surface text-foreground shadow-md border border-sentinel-cyan/30"
              : "text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5"
          )}
          aria-pressed={theme === "dark"}
        >
          <Moon className="w-4 h-4 text-sentinel-purple" />
          Dark
        </button>
      </div>

      <label className="flex items-center justify-between gap-4 cursor-pointer">
        <span className="text-sm text-muted-foreground">Quick toggle</span>
        <button
          type="button"
          role="switch"
          aria-checked={theme === "dark"}
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className={cn(
            "relative w-14 h-7 rounded-full transition-colors duration-300 shrink-0",
            theme === "dark" ? "bg-sentinel-cyan/30" : "bg-muted"
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-md flex items-center justify-center transition-transform duration-300",
              theme === "dark" ? "translate-x-7" : "translate-x-0"
            )}
          >
            {theme === "dark" ? (
              <Moon className="w-3.5 h-3.5 text-sentinel-purple" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-sentinel-yellow" />
            )}
          </span>
        </button>
      </label>
    </div>
  );
}
