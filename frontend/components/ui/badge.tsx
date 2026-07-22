import { cn } from "@/lib/utils";
import { Severity } from "@/types";

const severityStyles: Record<Severity, string> = {
  low: "bg-sentinel-green/15 text-sentinel-green border-sentinel-green/30",
  medium: "bg-sentinel-yellow/15 text-sentinel-yellow border-sentinel-yellow/30",
  high: "bg-sentinel-orange/15 text-sentinel-orange border-sentinel-orange/30",
  critical: "bg-sentinel-red/15 text-sentinel-red border-sentinel-red/30 animate-pulse-glow",
};

export function Badge({
  children,
  severity,
  className,
}: {
  children: React.ReactNode;
  severity?: Severity | string;
  className?: string;
}) {
  const style =
    severity && severity in severityStyles
      ? severityStyles[severity as Severity]
      : "bg-white/5 text-muted-foreground border-white/10";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium uppercase tracking-wide",
        style,
        className
      )}
    >
      {children}
    </span>
  );
}
