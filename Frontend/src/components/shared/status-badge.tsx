import * as React from "react";

import { cn } from "@/lib/utils";

export interface StatusBadgeProps {
  /** The status string/enum value to display. */
  status: string;
  /** Human-friendly label; falls back to the raw status when omitted. */
  label?: string;
  /** Tailwind color classes (bg/text + dark variants) for the badge. */
  colorClassName?: string;
  className?: string;
}

/**
 * Compact pill badge for entity statuses (follow-up, property, activity, role).
 *
 * The color classes typically come from the `*_COLORS` maps defined in
 * `@/constants`, keeping the visual language consistent across the app.
 */
export function StatusBadge({
  status,
  label,
  colorClassName,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors",
        colorClassName ?? "bg-muted text-muted-foreground",
        className,
      )}
      data-status={status}
    >
      {label ?? status}
    </span>
  );
}
