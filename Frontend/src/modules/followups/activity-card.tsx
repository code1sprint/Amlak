"use client";

/**
 * AMLAK CRM — Activity Card
 * -------------------------
 * Compact, animated card representing a single follow-up activity. Renders the
 * type icon, title/description, linked customer, schedule label, consultant
 * avatar, status badge, and permission-gated quick actions (Complete / Edit /
 * Delete). Designed for the Upcoming, Completed and Day-detail lists.
 */

import Link from "next/link";
import * as React from "react";
import { motion } from "framer-motion";
import {
  CheckIcon,
  ClockIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";

import { ACTIVITY_STATUS_COLORS, ACTIVITY_STATUS_LABELS, ACTIVITY_TYPE_LABELS } from "@/constants";
import { ActivityStatus, type Activity, type Customer, type User } from "@/types";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { getInitials } from "@/utils/format";
import { activityColor, activityIcon } from "./activity-visuals";
import { formatCompletedAgo, formatScheduleLabel, isOverdue } from "./date-utils";

export interface ActivityCardProps {
  activity: Activity;
  /** Optional linked customer (resolved by the parent for the name + link). */
  customer?: Pick<Customer, "id" | "name">;
  /** Optional consultant user shown as the avatar. */
  consultant?: Pick<User, "id" | "name">;
  /** Staggered entrance animation index. */
  index?: number;
  /** Whether the current role may mark the activity complete. */
  canComplete?: boolean;
  /** Whether the current role may edit the activity. */
  canEdit?: boolean;
  /** Whether the current role may delete the activity. */
  canDelete?: boolean;
  /** Fired when "Complete" is clicked. */
  onComplete?: (activity: Activity) => void;
  /** Fired when "Edit" is clicked. */
  onEdit?: (activity: Activity) => void;
  /** Fired when "Delete" is clicked. */
  onDelete?: (activity: Activity) => void;
  className?: string;
}

export function ActivityCard({
  activity,
  customer,
  consultant,
  index = 0,
  canComplete = true,
  canEdit = true,
  canDelete = true,
  onComplete,
  onEdit,
  onDelete,
  className,
}: ActivityCardProps) {
  const Icon = activityIcon(activity.type);
  const color = activityColor(activity.type);
  const overdue = isOverdue(activity);
  const isCompleted = activity.status === ActivityStatus.COMPLETED;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: "easeOut", delay: Math.min(index * 0.04, 0.3) }}
      className={cn(
        "group flex gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 transition-shadow hover:shadow-sm",
        overdue && "ring-amber-400/60 dark:ring-amber-500/40",
        className,
      )}
    >
      {/* Type icon */}
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          color,
        )}
        aria-hidden
      >
        <Icon className="size-5" />
      </div>

      {/* Body */}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate font-medium text-foreground">
                {activity.title}
              </h3>
              <StatusBadge
                status={activity.status}
                label={ACTIVITY_STATUS_LABELS[activity.status]}
                colorClassName={ACTIVITY_STATUS_COLORS[activity.status]}
              />
              {overdue ? (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                  Overdue
                </span>
              ) : null}
            </div>
            {activity.description ? (
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {activity.description}
              </p>
            ) : null}
          </div>
        </div>

        {/* Meta row */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-medium">
            <Icon className="size-3.5 opacity-70" />
            {ACTIVITY_TYPE_LABELS[activity.type]}
          </span>
          {customer ? (
            <Link
              href={`/customers/${customer.id}`}
              className="inline-flex items-center gap-1 transition-colors hover:text-foreground hover:underline"
            >
              {customer.name}
            </Link>
          ) : (
            <span>—</span>
          )}
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="size-3.5 opacity-70" />
            {isCompleted
              ? activity.completedAt
                ? formatCompletedAgo(activity.completedAt)
                : "Completed"
              : formatScheduleLabel(activity.scheduledAt)}
          </span>
          {consultant ? (
            <span className="inline-flex items-center gap-1.5">
              <Avatar className="size-5">
                <AvatarFallback className="bg-muted text-[10px] font-semibold">
                  {getInitials(consultant.name) || "?"}
                </AvatarFallback>
              </Avatar>
              {consultant.name}
            </span>
          ) : null}
        </div>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1">
        {!isCompleted && canComplete ? (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8 text-green-600 hover:bg-green-500/10 hover:text-green-600"
            aria-label="علامت‌گذاری به‌عنوان تکمیل‌شده"
            title="تکمیل شد"
            onClick={() => onComplete?.(activity)}
          >
            <CheckIcon className="size-4" />
          </Button>
        ) : null}
        {canEdit ? (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label="ویرایش فعالیت"
            title="ویرایش"
            onClick={() => onEdit?.(activity)}
          >
            <PencilIcon className="size-4" />
          </Button>
        ) : null}
        {canDelete ? (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8 text-destructive hover:bg-destructive/10"
            aria-label="حذف فعالیت"
            title="حذف"
            onClick={() => onDelete?.(activity)}
          >
            <Trash2Icon className="size-4" />
          </Button>
        ) : null}
      </div>
    </motion.article>
  );
}
