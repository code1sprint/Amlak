"use client";

/**
 * AMLAK CRM — Activity Card
 * -------------------------
 * Compact, animated card representing a single follow-up activity. Renders the
 * type icon, title/description, linked customer, schedule label, consultant
 * avatar, status badge, and permission-gated quick actions (Complete / Edit /
 * Delete).
 *
 * `compact` (workbench columns) stacks title, wrapping meta chips and a footer
 * action row so narrow ~256px columns stay packed. The default layout stays a
 * horizontal row for list / day-detail views.
 */

import Link from "next/link";
import * as React from "react";
import { motion } from "framer-motion";
import {
  Building2Icon,
  CheckIcon,
  ClockIcon,
  PencilIcon,
  PhoneIcon,
  SparklesIcon,
  Trash2Icon,
  ZapIcon,
} from "lucide-react";

import {
  type AIPrioritizedActivityItem,
} from "@/services/activity-service";

import { ACTIVITY_STATUS_COLORS, ACTIVITY_STATUS_LABELS, ACTIVITY_TYPE_LABELS, ACTIVITY_OUTCOME_LABELS } from "@/constants";
import {
  ActivityOutcome,
  ActivityStatus,
  ActivityType,
  type Activity,
  type Customer,
  type User,
} from "@/types";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { getInitials } from "@/utils/format";
import { normalizeIranMobile } from "@/utils/phone";
import { activityColor, activityIcon } from "./activity-visuals";
import {
  formatCompletedAgo,
  formatScheduleLabel,
  getActivityHeat,
  isOverdue,
  OVERDUE_LABEL,
  resolveTargetRescheduleIso,
} from "./date-utils";
import { PreCallBriefingDialog } from "./pre-call-briefing-dialog";

function outcomeLabel(outcome?: string | null): string | null {
  if (!outcome) return null;
  if (outcome in ACTIVITY_OUTCOME_LABELS) {
    return ACTIVITY_OUTCOME_LABELS[outcome as ActivityOutcome];
  }
  return outcome;
}

function customerTelHref(
  customer?: Pick<Customer, "mobile" | "phone" | "contactRestricted">,
): string | null {
  if (!customer || customer.contactRestricted) return null;
  const raw = customer.mobile || customer.phone || "";
  if (!raw.trim()) return null;
  const normalized = normalizeIranMobile(raw);
  if (normalized) return `tel:${normalized}`;
  const digits = raw.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : null;
}

const HEAT_BADGE: Record<string, string> = {
  "overdue-hot": "badge-destructive",
  overdue: "badge-warning",
  soon: "badge-amber",
  today: "badge-info",
};

function ActivityTypeGlyph({
  type,
  className,
}: {
  type: ActivityType;
  className?: string;
}) {
  return React.createElement(activityIcon(type), { className, "aria-hidden": true });
}

export interface ActivityCardProps {
  activity: Activity;
  /** Optional linked customer (resolved by the parent for the name + link + tel). */
  customer?: Pick<Customer, "id" | "name" | "mobile" | "phone" | "contactRestricted">;
  /** Optional second party customer in joint meetings/visits. */
  secondaryCustomer?: Pick<Customer, "id" | "name" | "mobile" | "phone" | "contactRestricted">;
  /** Optional consultant user shown as the avatar. */
  consultant?: Pick<User, "id" | "name">;
  /** Short label for linked lead (e.g. «خرید · علاقه‌مند · سعادت‌آباد»). */
  leadLabel?: string;
  /** Resolved property title/address — omit when unknown (do not invent). */
  propertyLabel?: string;
  /**
   * Stacked, packed layout for narrow workbench columns.
   * List / day-detail views should leave this unset.
   */
  compact?: boolean;
  /** Alias for `compact` — workbench board columns. */
  variant?: "default" | "board";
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
  /** Fired when quick 1-click reschedule to AI suggested time is clicked. */
  onReschedule?: (activity: Activity, targetIso: string) => void;
  /** Optional AI prioritization info */
  aiPriority?: AIPrioritizedActivityItem;
  /** Optional preloaded briefing data for PreCallBriefingDialog */
  preloadedBriefingData?: import("@/services/activity-service").AIPreCallBriefingResponse | null;
  className?: string;
}

export function ActivityCard({
  activity,
  customer,
  secondaryCustomer,
  consultant,
  leadLabel,
  propertyLabel,
  compact = false,
  variant = "default",
  index = 0,
  canComplete = true,
  canEdit = true,
  canDelete = true,
  onComplete,
  onEdit,
  onDelete,
  onReschedule,
  aiPriority,
  preloadedBriefingData,
  className,
}: ActivityCardProps) {
  const board = compact || variant === "board";
  const color = activityColor(activity.type);
  const overdue = isOverdue(activity);
  const isCompleted = activity.status === ActivityStatus.COMPLETED;
  const resolvedOutcome = outcomeLabel(activity.outcome);
  const heat = getActivityHeat(activity);
  const telHref = customerTelHref(customer);
  const heatBadgeClass = heat.level !== "none" ? HEAT_BADGE[heat.level] : "";

  const [isRescheduling, setIsRescheduling] = React.useState(false);
  const [briefingOpen, setBriefingOpen] = React.useState(false);

  React.useEffect(() => {
    setIsRescheduling(false);
  }, [activity.scheduledAt]);

  const heatDot =
    heat.level !== "none" ? (
      <span
        className={cn(
          "size-2 shrink-0 rounded-full",
          board && "mt-1.5",
          heat.level === "overdue-hot" && "bg-destructive",
          heat.level === "overdue" && "bg-amber-500",
          heat.level === "soon" && "bg-orange-400",
          heat.level === "today" && "bg-primary",
        )}
        title={heat.label}
        aria-hidden
      />
    ) : null;

  const statusBadge = (
    <StatusBadge
      status={activity.status}
      label={ACTIVITY_STATUS_LABELS[activity.status]}
      colorClassName={ACTIVITY_STATUS_COLORS[activity.status]}
      className={board ? "px-2 py-px text-[11px]" : undefined}
    />
  );

  const heatBadge =
    heat.level !== "none" ? (
      <span
        className={cn(
          "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium",
          board && "px-1.5 py-px text-[11px]",
          heatBadgeClass,
        )}
      >
        {heat.label}
      </span>
    ) : overdue ? (
      <span
        className={cn(
          "badge-warning inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium",
          board && "px-1.5 py-px text-[11px]",
        )}
      >
        {OVERDUE_LABEL}
      </span>
    ) : null;

  const aiBadge = aiPriority ? (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold border shrink-0",
        aiPriority.priority === "CRITICAL"
          ? "bg-rose-500/10 text-rose-600 border-rose-500/30 dark:text-rose-400 font-bold"
          : aiPriority.priority === "HIGH"
            ? "bg-amber-500/10 text-amber-600 border-amber-500/30 dark:text-amber-400"
            : "bg-muted text-muted-foreground border-border/50",
        board && "text-[9px] px-1 py-0",
      )}
      title={aiPriority.suggestedAction ? `اقدام پیشنهادی: ${aiPriority.suggestedAction}` : aiPriority.reason}
    >
      <SparklesIcon className="size-2.5" />
      {aiPriority.priority === "CRITICAL"
        ? "فوری و حیاتی"
        : aiPriority.priority === "HIGH"
          ? "اولویت بالا"
          : "عادی"}
    </span>
  ) : null;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: "easeOut", delay: Math.min(index * 0.04, 0.3) }}
      className={cn(
        "group w-full min-w-0 rounded-xl bg-card ring-1 ring-foreground/10 transition-shadow hover:shadow-sm",
        board ? "flex flex-col gap-2 p-2.5" : "flex gap-3 p-4",
        overdue && "ring-amber-400/60 dark:ring-amber-500/40",
        heat.level === "overdue-hot" && "ring-destructive/50 dark:ring-destructive/40",
        className,
      )}
    >
      <div className={cn("flex min-w-0 gap-2.5", !board && "flex-1 gap-3")}>
        <div
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full",
            board ? "size-8" : "size-10",
            color,
          )}
          aria-hidden
        >
          <ActivityTypeGlyph
            type={activity.type}
            className={cn(board ? "size-3.5" : "size-5")}
          />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          {board ? (
            <div className="space-y-1">
              <div className="flex items-start gap-1.5">
                {heatDot}
                <h3 className="min-w-0 flex-1 text-sm font-medium leading-snug text-foreground [overflow-wrap:anywhere] line-clamp-2">
                  {activity.title}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {statusBadge}
                {heatBadge}
                {aiBadge}
              </div>
            </div>
          ) : (
            <div className="flex min-w-0 items-start justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  {heatDot ? <span className="inline-flex self-center">{heatDot}</span> : null}
                  <h3 className="truncate font-medium text-foreground">
                    {activity.title}
                  </h3>
                  {statusBadge}
                  {heatBadge}
                  {aiBadge}
                </div>
              </div>
            </div>
          )}

          {aiPriority?.suggestedAction ? (
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-primary/90 bg-primary/[0.04] p-1.5 rounded-lg border border-primary/15">
              <span className="line-clamp-1 min-w-0 flex-1">
                <span className="font-semibold text-primary">پیشنهاد هوش مصنوعی:</span> {aiPriority.suggestedAction}
              </span>
              {onReschedule && !isCompleted && overdue && !isRescheduling ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setIsRescheduling(true);
                    const targetIso = resolveTargetRescheduleIso(
                      aiPriority.suggestedScheduledAt,
                      aiPriority.suggestedTimeSlot,
                    );
                    onReschedule(activity, targetIso);
                  }}
                  className="h-5 text-[10px] gap-1 px-1.5 border-primary/30 text-primary hover:bg-primary/15 hover:text-primary shrink-0 font-medium"
                  title="انتقال سریع به زمان پیشنهادی هوش مصنوعی"
                >
                  <ClockIcon className="size-2.5 text-primary" />
                  <span>
                    انتقال به {aiPriority.suggestedTimeSlot ? aiPriority.suggestedTimeSlot.split("-")[0]?.trim() || aiPriority.suggestedTimeSlot : "زمان پیشنهادی"}
                  </span>
                </Button>
              ) : null}
            </div>
          ) : null}

          {activity.description ? (
            <p
              className={cn(
                "text-sm text-muted-foreground",
                board ? "line-clamp-1" : "line-clamp-2",
              )}
            >
              {activity.description}
            </p>
          ) : null}
          {isCompleted && resolvedOutcome ? (
            <p className={cn("text-sm text-foreground/80", board && "line-clamp-2")}>
              <span className="text-muted-foreground">نتیجه: </span>
              <span className="font-medium">{resolvedOutcome}</span>
              {activity.outcomeNote ? (
                <span className="text-muted-foreground">
                  {" "}
                  — {activity.outcomeNote}
                </span>
              ) : null}
            </p>
          ) : null}

          <div
            className={cn(
              "flex flex-wrap items-center text-xs text-muted-foreground",
              board ? "gap-x-2 gap-y-1 pt-0.5" : "gap-x-3 gap-y-1 pt-1",
            )}
          >
            <span className="inline-flex items-center gap-1 font-medium">
              <ActivityTypeGlyph
                type={activity.type}
                className="size-3.5 shrink-0 opacity-70"
              />
              {ACTIVITY_TYPE_LABELS[activity.type]}
            </span>
            {customer ? (
              <Link
                href={`/customers/${customer.id}`}
                className="inline-flex max-w-full min-w-0 truncate transition-colors hover:text-foreground hover:underline"
              >
                {customer.name}
              </Link>
            ) : (
              <span>—</span>
            )}
            {secondaryCustomer ? (
              <span className="inline-flex max-w-full min-w-0 items-center gap-1 truncate rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-primary">
                طرف دوم:{" "}
                <Link
                  href={`/customers/${secondaryCustomer.id}`}
                  className="font-semibold hover:underline"
                >
                  {secondaryCustomer.name}
                </Link>
              </span>
            ) : null}
            {leadLabel ? (
              <span
                className="inline-flex max-w-full min-w-0 truncate rounded-md bg-muted/80 px-1.5 py-0.5 text-[11px] font-medium text-foreground/80"
                title={leadLabel}
              >
                لید: {leadLabel}
              </span>
            ) : activity.leadId ? (
              <span className="inline-flex items-center gap-1 text-[11px]">
                لید مرتبط
              </span>
            ) : null}
            {propertyLabel ? (
              <span
                className="inline-flex max-w-full min-w-0 items-center gap-1 truncate rounded-md bg-muted/80 px-1.5 py-0.5 text-[11px] font-medium text-foreground/80"
                title={propertyLabel}
              >
                <Building2Icon className="size-3 shrink-0 opacity-70" />
                {propertyLabel}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1">
              <ClockIcon className="size-3.5 shrink-0 opacity-70" />
              {isCompleted
                ? activity.completedAt
                  ? formatCompletedAgo(activity.completedAt)
                  : "تکمیل شده"
                : formatScheduleLabel(activity.scheduledAt)}
            </span>
            {consultant ? (
              <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
                <Avatar className="size-5 shrink-0">
                  <AvatarFallback className="bg-muted text-[10px] font-semibold">
                    {getInitials(consultant.name) || "?"}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate">{consultant.name}</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div
        className={cn(
          "flex shrink-0 flex-wrap items-center gap-1",
          board
            ? "justify-start border-t border-border/50 pt-2 md:pt-1.5"
            : "self-start sm:self-center",
        )}
      >
        {!isCompleted ? (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-10 text-primary hover:bg-primary/10 hover:text-primary md:size-8"
            aria-label="آماده‌سازی قبل از پیگیری"
            title="آماده‌سازی قبل از پیگیری (هوش مصنوعی)"
            onClick={() => setBriefingOpen(true)}
          >
            <SparklesIcon className="size-4" />
          </Button>
        ) : null}
        {telHref && !isCompleted ? (
          <a
            href={telHref}
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon" }),
              "size-10 text-primary hover:bg-primary/10 hover:text-primary md:size-8",
            )}
            aria-label="تماس با مشتری"
            title="تماس"
          >
            <PhoneIcon className="size-4" />
          </a>
        ) : null}
        {!isCompleted && canComplete ? (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-10 text-success hover:bg-success/10 hover:text-success md:size-8"
            aria-label="علامت‌گذاری به‌عنوان تکمیل‌شده"
            title="تکمیل شد"
            onClick={() => onComplete?.(activity)}
          >
            <CheckIcon className="size-4" />
          </Button>
        ) : null}
        {onReschedule && !isCompleted && overdue && !isRescheduling ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-10 gap-1 px-2.5 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary md:h-8 md:px-2"
            title={`تمدید هوشمند به ${aiPriority?.suggestedTimeSlot || "فردا ۱۰:۳۰"}`}
            onClick={() => {
              setIsRescheduling(true);
              const targetIso = resolveTargetRescheduleIso(
                aiPriority?.suggestedScheduledAt,
                aiPriority?.suggestedTimeSlot,
              );
              onReschedule(activity, targetIso);
            }}
          >
            <ClockIcon className="size-3.5 text-primary" />
            <span className={cn(board ? "text-[11px]" : "text-xs")}>تمدید</span>
          </Button>
        ) : null}
        {canEdit ? (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-10 md:size-8"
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
            className="size-10 text-destructive hover:bg-destructive/10 md:size-8"
            aria-label="حذف فعالیت"
            title="حذف"
            onClick={() => onDelete?.(activity)}
          >
            <Trash2Icon className="size-4" />
          </Button>
        ) : null}
      </div>

      <PreCallBriefingDialog
        open={briefingOpen}
        onOpenChange={setBriefingOpen}
        activity={activity}
        customer={customer}
        preloadedData={preloadedBriefingData}
      />
    </motion.article>
  );
}
