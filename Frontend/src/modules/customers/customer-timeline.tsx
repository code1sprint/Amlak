"use client";

/**
 * AMLAK CRM — Customer Timeline
 * -----------------------------
 * Vertical timeline of activities for a single customer. Pulls data from the
 * activity store (scoped to the customer) and provides an inline "add
 * activity" form.
 */

import * as React from "react";
import { motion } from "framer-motion";
import {
  BellRingIcon,
  CalendarClockIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  PhoneIcon,
  StickyNoteIcon,
  UsersIcon,
  type LucideIcon,
  Loader2Icon,
  PlusIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  ACTIVITY_OUTCOME_LABELS,
  ACTIVITY_STATUS_COLORS,
  ACTIVITY_STATUS_LABELS,
  ACTIVITY_TYPE_COLORS,
  ACTIVITY_TYPE_LABELS,
} from "@/constants";
import {
  ActivityOutcome,
  ActivityStatus,
  ActivityType,
  type Activity,
  type Customer,
  type User,
} from "@/types";
import { useActivityStore } from "@/store/activity-store";
import { useUserStore } from "@/store/user-store";
import {
  EmptyState,
  ListSkeleton,
  StatusBadge,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateTimePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ActivityForm } from "@/modules/followups/activity-form";
import { isSmsActivityType } from "@/modules/followups/activity-schema";
import { formatRelativeTime, formatShortDate } from "@/utils/format";
import { cn } from "@/lib/utils";

const ACTIVITY_ICON: Record<ActivityType, LucideIcon> = {
  [ActivityType.CALL]: PhoneIcon,
  [ActivityType.MEETING]: UsersIcon,
  [ActivityType.VISIT]: MapPinIcon,
  [ActivityType.REMINDER]: BellRingIcon,
  [ActivityType.NOTE]: StickyNoteIcon,
  [ActivityType.EMAIL]: MailIcon,
  [ActivityType.WHATSAPP]: MessageCircleIcon,
};

export interface CustomerTimelineProps {
  customerId: string;
  /** Used when registering a MEETING so SMS confirm flow can run. */
  customer?: Customer;
  consultants?: User[];
}

export function CustomerTimeline({
  customerId,
  customer,
  consultants = [],
}: CustomerTimelineProps) {
  const activities = useActivityStore((s) => s.activities);
  const loading = useActivityStore((s) => s.loading);
  const fetchActivities = useActivityStore((s) => s.fetchActivities);
  const setFilterCustomer = useActivityStore((s) => s.setFilterCustomer);
  const createActivity = useActivityStore((s) => s.createActivity);

  // Scope the activity store to this customer.
  React.useEffect(() => {
    setFilterCustomer(customerId);
    // fetchActivities is triggered by setFilterCustomer.
    void fetchActivities();
  }, [customerId, setFilterCustomer, fetchActivities]);

  return (
    <div className="space-y-4">
      <AddActivityForm
        customerId={customerId}
        customer={customer}
        consultants={consultants}
        onCreate={createActivity}
        onMeetingCreated={() => void fetchActivities()}
      />
      {loading ? (
        <ListSkeleton items={3} />
      ) : activities.length === 0 ? (
        <EmptyState
          icon={CalendarClockIcon}
          title="هنوز فعالیتی ثبت نشده است"
          description="تماس‌ها، جلسات و بازدیدها را ثبت کنید تا خط زمانی این مشتری شکل بگیرد."
        />
      ) : (
        <Timeline activities={activities} />
      )}
    </div>
  );
}

function Timeline({ activities }: { activities: Activity[] }) {
  return (
    <ol className="relative space-y-1">
      {activities.map((activity, index) => (
        <TimelineItem
          key={activity.id}
          activity={activity}
          isLast={index === activities.length - 1}
        />
      ))}
    </ol>
  );
}

function TimelineItem({
  activity,
  isLast,
}: {
  activity: Activity;
  isLast: boolean;
}) {
  const Icon = ACTIVITY_ICON[activity.type] ?? StickyNoteIcon;
  return (
    <motion.li
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
      className="relative flex gap-3 pb-5"
    >
      {/* Connector line */}
      {!isLast ? (
        <span
          aria-hidden
          className="absolute top-9 left-[15px] h-[calc(100%-12px)] w-px bg-border"
        />
      ) : null}

      {/* Icon node */}
      <span
        className={cn(
          "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full",
          ACTIVITY_TYPE_COLORS[activity.type],
        )}
      >
        <Icon className="size-4" />
      </span>

      {/* Content */}
      <div className="min-w-0 flex-1 rounded-lg bg-muted/40 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-sm font-medium text-foreground">
              {activity.title}
            </p>
            {activity.secondaryCustomerId ? (
              <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                نشست مشترک
              </span>
            ) : null}
          </div>
          <StatusBadge
            status={activity.status}
            label={ACTIVITY_STATUS_LABELS[activity.status]}
            colorClassName={ACTIVITY_STATUS_COLORS[activity.status]}
          />
        </div>
        {activity.description ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {activity.description}
          </p>
        ) : null}
        {activity.status === ActivityStatus.COMPLETED && activity.outcome ? (
          <p className="mt-1 text-sm text-foreground/80">
            <span className="text-muted-foreground">نتیجه: </span>
            <span className="font-medium">
              {ACTIVITY_OUTCOME_LABELS[activity.outcome as ActivityOutcome] ??
                activity.outcome}
            </span>
            {activity.outcomeNote ? (
              <span className="text-muted-foreground">
                {" "}
                — {activity.outcomeNote}
              </span>
            ) : null}
          </p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className="font-medium text-foreground">
              {ACTIVITY_TYPE_LABELS[activity.type]}
            </span>
          </span>
          <span title={activity.scheduledAt}>
            {formatShortDate(activity.scheduledAt)} ·{" "}
            {formatRelativeTime(activity.scheduledAt)}
          </span>
        </div>
      </div>
    </motion.li>
  );
}

/* -------------------------------------------------------------------------- */
/* Inline add-activity form                                                    */
/* -------------------------------------------------------------------------- */

function AddActivityForm({
  customerId,
  customer,
  consultants = [],
  onCreate,
  onMeetingCreated,
}: {
  customerId: string;
  customer?: Customer;
  consultants?: User[];
  onCreate: ReturnType<typeof useActivityStore.getState>["createActivity"];
  onMeetingCreated?: () => void;
}) {
  const currentUser = useUserStore((s) => s.currentUser);
  const [type, setType] = React.useState<ActivityType>(ActivityType.CALL);
  const [title, setTitle] = React.useState("");
  const [scheduledAt, setScheduledAt] = React.useState<string>(
    defaultDatetimeLocal(),
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [smsFormOpen, setSmsFormOpen] = React.useState(false);

  const customersForSms = React.useMemo(() => {
    if (customer) return [customer];
    return [];
  }, [customer]);

  const needsSmsFlow = isSmsActivityType(type);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (needsSmsFlow) {
      // Full form with SMS confirm + reminder scheduling (CALL / MEETING / VISIT).
      setSmsFormOpen(true);
      return;
    }
    if (!title.trim()) {
      toast.error("لطفاً یک عنوان وارد کنید");
      return;
    }
    setSubmitting(true);
    try {
      await onCreate({
        customerId,
        type,
        title: title.trim(),
        description: "",
        status: ActivityStatus.PENDING,
        scheduledAt: new Date(scheduledAt).toISOString(),
        completedAt: null,
        consultantId: currentUser?.id ?? "u-001",
      });
      toast.success("فعالیت افزوده شد");
      setTitle("");
      setScheduledAt(defaultDatetimeLocal());
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "افزودن فعالیت ناموفق بود",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const smsTypeLabel = ACTIVITY_TYPE_LABELS[type];

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-2 rounded-xl bg-card p-3 ring-1 ring-foreground/10 sm:grid-cols-[140px_1fr_auto_auto] sm:items-center"
      >
        <Select
          value={type}
          onValueChange={(v) => setType(v as ActivityType)}
          items={Object.values(ActivityType).map((t) => ({
            value: t,
            label: ACTIVITY_TYPE_LABELS[t],
          }))}
        >
          <SelectTrigger className="w-full" aria-label="نوع فعالیت">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.values(ActivityType).map((t) => (
              <SelectItem key={t} value={t}>
                {ACTIVITY_TYPE_LABELS[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            needsSmsFlow
              ? `برای ${smsTypeLabel} روی افزودن بزنید (پیامک در مودال بعدی)`
              : "عنوان فعالیت…"
          }
          className="w-full"
          disabled={needsSmsFlow}
        />
        <DateTimePicker
          value={scheduledAt ? new Date(scheduledAt) : undefined}
          onChange={(date) => setScheduledAt(date.toISOString())}
          className="w-full sm:w-auto"
        />
        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <Loader2Icon className="animate-spin" />
          ) : (
            <PlusIcon />
          )}
          افزودن
        </Button>
      </form>

      <ResponsiveDialog open={smsFormOpen} onOpenChange={setSmsFormOpen}>
        <ResponsiveDialogContent className="flex max-h-[min(76vh,calc(100dvh-7.5rem))] flex-col gap-3 overflow-hidden p-4 sm:max-w-lg">
          <ResponsiveDialogHeader className="shrink-0">
            <ResponsiveDialogTitle>ثبت {smsTypeLabel} با پیامک</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              پس از تأیید مودال پیامک، تأیید فوری ارسال و یادآوری یک ساعت قبل
              زمان‌بندی می‌شود (تماس، جلسه و بازدید).
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto pe-1">
            <ActivityForm
              key={type}
              customers={customersForSms}
              consultants={consultants}
              defaultCustomerId={customerId}
              defaultScheduledAt={scheduledAt}
              defaultType={type}
              onSuccess={() => {
                setSmsFormOpen(false);
                onMeetingCreated?.();
              }}
            />
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </>
  );
}

/** Produce a `datetime-local`-compatible string for "now". */
function defaultDatetimeLocal(): string {
  const tzOffset = new Date().getTimezoneOffset() * 60000;
  return new Date(Date.now() - tzOffset).toISOString().slice(0, 16);
}
