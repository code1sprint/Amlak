"use client";

/**
 * RecentActivity — Scrollable, timeline-style feed of the latest activities.
 * Each entry shows an icon (per type), title, customer name, and a relative
 * timestamp. Renders a loading skeleton while data is still loading.
 */

import * as React from "react";
import {
  CalendarCheckIcon,
  MailIcon,
  MessageSquareIcon,
  NotebookPenIcon,
  BellRingIcon,
  PhoneIcon,
  StickerIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { SectionCard, ListSkeleton, EmptyState } from "@/components/shared";
import { ACTIVITY_TYPE_COLORS, ACTIVITY_TYPE_LABELS } from "@/constants";
import { ActivityType } from "@/types";
import type { Activity } from "@/types";
import { formatRelativeTime } from "@/utils/format";
import { cn } from "@/lib/utils";

export interface RecentActivityProps {
  activities: Activity[];
  loading: boolean;
  customerNameById: Record<string, string>;
}

const ACTIVITY_ICONS: Record<ActivityType, LucideIcon> = {
  [ActivityType.CALL]: PhoneIcon,
  [ActivityType.MEETING]: CalendarCheckIcon,
  [ActivityType.VISIT]: StickerIcon,
  [ActivityType.REMINDER]: BellRingIcon,
  [ActivityType.NOTE]: NotebookPenIcon,
  [ActivityType.EMAIL]: MailIcon,
  [ActivityType.WHATSAPP]: MessageSquareIcon,
};

export function RecentActivity({ activities, loading, customerNameById }: RecentActivityProps) {
  return (
    <SectionCard
      title="فعالیت‌های اخیر"
      description="آخرین تعاملات در سراسر فرآیند فروش"
      contentClassName="p-0"
    >
      {loading ? (
        <div className="p-4">
          <ListSkeleton items={5} />
        </div>
      ) : activities.length === 0 ? (
        <EmptyState title="فعالیتی ثبت نشده است" description="تعاملات جدید اینجا نمایش داده می‌شوند." />
      ) : (
        <ol className="show-scrollbar max-h-[420px] divide-y divide-border/60 overflow-y-auto overscroll-contain">
          {activities.map((activity) => {
            const Icon = ACTIVITY_ICONS[activity.type] ?? NotebookPenIcon;
            const customer = customerNameById[activity.customerId] ?? "مشتری ناشناخته";
            return (
              <li key={activity.id} className="flex items-start gap-3 px-4 py-3">
                <span
                  className={cn(
                    "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full",
                    ACTIVITY_TYPE_COLORS[activity.type],
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="truncate text-sm font-medium text-foreground">{activity.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{customer}</p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                    {ACTIVITY_TYPE_LABELS[activity.type]}
                  </span>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {formatRelativeTime(activity.scheduledAt)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </SectionCard>
  );
}
