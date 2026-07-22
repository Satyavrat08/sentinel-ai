import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

const variants = {
  default: "bg-sentinel-cyan text-sentinel-bg hover:bg-sentinel-cyan/90 font-semibold",
  outline: "border border-sentinel-cyan/30 text-sentinel-cyan hover:bg-sentinel-cyan/10",
  ghost: "text-muted-foreground hover:text-foreground hover:bg-white/5",
  danger: "bg-sentinel-red/20 text-sentinel-red border border-sentinel-red/30 hover:bg-sentinel-red/30",
};

const sizes = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "md", disabled, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center rounded-lg transition-all duration-200",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";
