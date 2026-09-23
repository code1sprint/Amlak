"use client";

/**
 * AMLAK CRM — Day Detail Panel
 * ----------------------------
 * Side panel rendered next to the calendar showing the activities for a
 * selected day. Lists compact activity cards and offers an "Add activity"
 * action that presets the chosen date.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarPlusIcon, XIcon } from "lucide-react";

import type { Activity, Customer, User } from "@/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ActivityCard } from "./activity-card";
import { formatScheduleDate, isSameDay } from "./date-utils";

export interface DayDetailPanelProps {
  date: Date | null;
  activities: Activity[];
  customers?: Customer[];
  consultants?: User[];
  /** Optional map of leadId → short label for activity cards. */
  leadLabelById?: Map<string, string>;
  /** Optional map of propertyId → title/address when already resolved. */
  propertyLabelById?: Map<string, string>;
  canComplete?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canCreate?: boolean;
  onComplete?: (activity: Activity) => void;
  onEdit?: (activity: Activity) => void;
  onDelete?: (activity: Activity) => void;
  onAddForDay?: (date: Date) => void;
  onClose?: () => void;
  className?: string;
}

export function DayDetailPanel({
  date,
  activities,
  customers,
  consultants,
  leadLabelById,
  propertyLabelById,
  canComplete = true,
  canEdit = true,
  canDelete = true,
  canCreate = true,
  onComplete,
  onEdit,
  onDelete,
  onAddForDay,
  onClose,
  className,
}: DayDetailPanelProps) {
  const customerById = React.useMemo(() => {
    const map = new Map<string, Customer>();
    customers?.forEach((c) => map.set(c.id, c));
    return map;
  }, [customers]);

  const userById = React.useMemo(() => {
    const map = new Map<string, User>();
    consultants?.forEach((u) => map.set(u.id, u));
    return map;
  }, [consultants]);

  const dayActivities = React.useMemo(() => {
    if (!date) return [];
    return activities
      .filter((a) => isSameDay(new Date(a.scheduledAt), date))
      .sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
      );
  }, [activities, date]);

  return (
    <div
      className={cn(
        "flex h-full flex-col rounded-xl bg-card ring-1 ring-foreground/10",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border/60 p-4">
        <div>
          <h3 className="font-heading text-sm font-semibold text-foreground">
            {date ? formatScheduleDate(date.toISOString()) : "یک روز را انتخاب کنید"}
          </h3>
          <p className="text-xs text-muted-foreground">
            {dayActivities.length} فعالیت
          </p>
        </div>
        <div className="flex items-center gap-1">
          {canCreate && date ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onAddForDay?.(date)}
            >
              <CalendarPlusIcon className="size-4" />
              <span className="hidden sm:inline">افزودن</span>
            </Button>
          ) : null}
          {onClose ? (
            <Button type="button" size="icon" variant="ghost" className="size-8" onClick={onClose} aria-label="بستن پنل">
              <XIcon className="size-4" />
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <AnimatePresence mode="popLayout">
          {dayActivities.length === 0 ? (
            <EmptyState
              key="empty"
              title={date ? "فعالیتی در این روز ثبت نشده است" : "هیچ روزی انتخاب نشده است"}
              description={
                date
                  ? "روز دیگری را انتخاب کنید یا فعالیت جدیدی برای این تاریخ ثبت کنید."
                  : "روی هر روز از تقویم کلیک کنید تا فعالیت‌هایش را ببینید."
              }
              action={
                canCreate && date ? (
                  <Button type="button" size="sm" onClick={() => onAddForDay?.(date)}>
                    <CalendarPlusIcon className="size-4" />
                    افزودن فعالیت
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              {dayActivities.map((activity, i) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  customer={customerById.get(activity.customerId)}
                  consultant={
                    activity.consultantId
                      ? userById.get(activity.consultantId)
                      : undefined
                  }
                  leadLabel={
                    activity.leadId
                      ? leadLabelById?.get(activity.leadId)
                      : undefined
                  }
                  propertyLabel={
                    activity.propertyId
                      ? propertyLabelById?.get(activity.propertyId)
                      : undefined
                  }
                  index={i}
                  canComplete={canComplete}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  onComplete={onComplete}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
