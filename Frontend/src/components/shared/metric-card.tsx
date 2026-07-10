"use client";

import * as React from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type MetricColor = "default" | "blue" | "green" | "amber" | "purple" | "red";

export interface MetricCardProps {
  title: string;
  value: React.ReactNode;
  icon: LucideIcon;
  /** Direction of the trend. */
  trend?: "up" | "down";
  /** Human-readable trend value, e.g. "+12.5%". */
  trendValue?: string;
  color?: MetricColor;
  className?: string;
}

const ICON_COLORS: Record<MetricColor, string> = {
  default: "bg-primary/10 text-primary",
  blue: "bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300",
  green: "bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-300",
  amber: "bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300",
  purple: "bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-300",
  red: "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300",
};

/**
 * Animated KPI / stat card with an icon chip, value, and optional trend.
 *
 * Uses framer-motion for a subtle entrance animation and a count-up effect
 * for numeric values.
 */
export function MetricCard({
  title,
  value,
  icon: Icon,
  trend,
  trendValue,
  color = "default",
  className,
}: MetricCardProps) {
  const numeric = typeof value === "number";
  const display = useCountUp(numeric ? value : 0, numeric ? 700 : 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn(
        "rounded-xl bg-card p-5 ring-1 ring-foreground/10 transition-shadow hover:shadow-sm",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-sm font-medium text-muted-foreground">{title}</p>
          <p className="font-heading text-display text-2xl tracking-tight text-foreground">
            {numeric ? display : value}
          </p>
        </div>
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            ICON_COLORS[color],
          )}
        >
          <Icon className="size-5" />
        </div>
      </div>

      {trend && trendValue ? (
        <div className="mt-3 flex items-center gap-1 text-xs">
          <span
            className={cn(
              "inline-flex items-center gap-0.5 font-medium",
              trend === "up" ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400",
            )}
          >
            {trend === "up" ? (
              <TrendingUpIcon className="size-3.5" />
            ) : (
              <TrendingDownIcon className="size-3.5" />
            )}
            {trendValue}
          </span>
          <span className="text-muted-foreground">vs last period</span>
        </div>
      ) : null}
    </motion.div>
  );
}

/** Animate a number from 0 to `target` over `duration` ms. */
function useCountUp(target: number, duration: number): string {
  const [value, setValue] = React.useState(0);

  React.useEffect(() => {
    if (duration <= 0) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return React.useMemo(() => {
    const rounded = Math.round(value);
    return rounded.toLocaleString();
  }, [value]);
}
