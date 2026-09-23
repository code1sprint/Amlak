"use client";

/**
 * Lightweight in-app cue — no push/websocket stack.
 * Surfaces overdue + upcoming-within-1h pending follow-ups.
 */

import * as React from "react";
import Link from "next/link";
import { BellRingIcon, TriangleAlertIcon } from "lucide-react";

import type { Activity } from "@/types";
import { toPersianDigits } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import {
  filterOverdueActivities,
  filterUpcomingWithinHour,
} from "./date-utils";

export interface FollowUpCueBannerProps {
  activities: Activity[];
  className?: string;
}

export function FollowUpCueBanner({
  activities,
  className,
}: FollowUpCueBannerProps) {
  const [now, setNow] = React.useState(() => new Date());

  React.useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const overdue = filterOverdueActivities(activities, now).length;
  const soon = filterUpcomingWithinHour(activities, now).length;

  if (overdue === 0 && soon === 0) return null;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-50 px-3 py-2.5 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-50",
        className,
      )}
      role="status"
    >
      <BellRingIcon className="size-4 shrink-0 text-amber-700 dark:text-amber-300" />
      <span className="font-medium">یادآوری پیگیری</span>
      {overdue > 0 ? (
        <Link
          href="/follow-ups"
          className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-medium text-destructive hover:underline"
        >
          <TriangleAlertIcon className="size-3" />
          {toPersianDigits(overdue)} سررسید گذشته
        </Link>
      ) : null}
      {soon > 0 ? (
        <Link
          href="/follow-ups"
          className="inline-flex items-center gap-1 rounded-full bg-amber-200/70 px-2.5 py-0.5 text-xs font-medium text-amber-950 hover:underline dark:bg-amber-400/20 dark:text-amber-100"
        >
          قرار نزدیک ۱ ساعت ({toPersianDigits(soon)})
        </Link>
      ) : null}
      <span className="text-xs text-amber-800/80 dark:text-amber-100/70">
        از حداکثر ۱۰۰۰ فعالیت اخیر
      </span>
    </div>
  );
}
