import { formatDistanceToNow } from "date-fns";
import { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  trend?: string;
  accent?: "cyan" | "red" | "orange" | "purple";
  loading?: boolean;
}

const accents = {
  cyan: "text-sentinel-cyan",
  red: "text-sentinel-red",
  orange: "text-sentinel-orange",
  purple: "text-sentinel-purple",
};

export function StatCard({ title, value, icon: Icon, trend, accent = "cyan", loading }: StatCardProps) {
  return (
    <Card className="relative overflow-hidden group hover:border-sentinel-cyan/30 transition-all duration-300">
      <div className="absolute top-0 right-0 w-24 h-24 bg-sentinel-cyan/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:bg-sentinel-cyan/10 transition-all" />
      <div className="flex items-start justify-between relative">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider">{title}</p>
          <p className={cn("text-3xl font-bold mt-2 font-mono", accents[accent], loading && "animate-pulse")}>
            {loading ? "—" : value}
          </p>
          {trend && <p className="text-xs text-muted-foreground mt-1">{trend}</p>}
        </div>
        <div className={cn("p-2.5 rounded-lg bg-white/5", accents[accent])}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </Card>
  );
}

export function formatRelativeTime(iso: string) {
  try {
    return formatDistanceToNow(new Date(iso), { addSuffix: true });
  } catch {
    return iso;
  }
}
