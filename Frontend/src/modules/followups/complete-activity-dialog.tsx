"use client";

/**
 * Complete-activity dialog — sales decision moment:
 * What was the result? What's next? When?
 * Optionally advances linked Lead stage + nextContactAt.
 */

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import * as React from "react";
import { AlertTriangleIcon, CheckCircle2Icon, Loader2Icon, SparklesIcon } from "lucide-react";
import { toast } from "sonner";
import {
  analyzeActivityNote,
  type AIAnalyzeNoteResponse,
} from "@/services/activity-service";

import {
  ACTIVITY_OUTCOME_LABELS,
  ACTIVITY_OUTCOME_REQUIRED_TYPES,
  ACTIVITY_TYPE_LABELS,
  LEAD_STAGE_LABELS,
} from "@/constants";
import {
  ActivityOutcome,
  ActivityStatus,
  ActivityType,
  FollowUpStatus,
  type Activity,
  type CreateActivityInput,
  type Lead,
  type LeadStage,
  type UpdateActivityInput,
  type UpdateLeadInput,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DateTimePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import * as leadService from "@/services/lead-service";
import {
  activityResultNoun,
  classifyLeadStageConsequence,
  formatLeadShortLabel,
  type LeadStageConsequenceMode,
} from "./lead-link-utils";

export interface CompleteActivityResult {
  updated: Activity;
  next?: Activity;
  lead?: Lead;
}

export interface CompleteActivityDialogProps {
  open: boolean;
  activity: Activity | null;
  onOpenChange: (open: boolean) => void;
  /** Persist COMPLETED + outcome on the current activity. */
  onComplete: (
    id: string,
    data: UpdateActivityInput,
  ) => Promise<Activity>;
  /** Optionally create the next PENDING follow-up. */
  onCreateNext?: (data: CreateActivityInput) => Promise<Activity>;
  /** Called after a successful complete (and optional next create / lead update). */
  onSuccess?: (result: CompleteActivityResult) => void;
}

const OUTCOME_OPTIONS = Object.values(ActivityOutcome);

const NEXT_TYPE_OPTIONS: ActivityType[] = [
  ActivityType.CALL,
  ActivityType.MEETING,
  ActivityType.VISIT,
  ActivityType.REMINDER,
  ActivityType.NOTE,
];

const LEAD_STAGE_OPTIONS = Object.values(FollowUpStatus);

type ChipKey = "48h" | "tomorrow" | "3days" | "week";

const SCHEDULE_CHIPS: {
  key: ChipKey;
  label: string;
  days?: number;
  hours?: number;
}[] = [
  { key: "48h", label: "۴۸ ساعت", hours: 48 },
  { key: "tomorrow", label: "فردا", days: 1 },
  { key: "3days", label: "۳ روز", days: 3 },
  { key: "week", label: "یک هفته", days: 7 },
];

const POST_VISIT_TITLE = "تماس پیگیری بعد از بازدید";
const POST_VISIT_DESCRIPTION = "ریتم توصیه‌شدهٔ پیگیری بعد از بازدید";

function addDaysKeepTime(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function postVisitNextAt(from: Date = new Date()): Date {
  return new Date(from.getTime() + 48 * 60 * 60 * 1000);
}

function isPostVisitCase(
  activity: Activity | null,
  outcome: string,
): boolean {
  if (!activity) return false;
  return (
    activity.type === ActivityType.VISIT ||
    outcome === ActivityOutcome.VISIT_DONE
  );
}

function defaultNextTitle(type: ActivityType, customerHint?: string): string {
  const typeLabel = ACTIVITY_TYPE_LABELS[type];
  return customerHint
    ? `پیگیری بعدی (${typeLabel})`
    : `پیگیری بعدی — ${typeLabel}`;
}

function outcomeRequired(type: ActivityType): boolean {
  return ACTIVITY_OUTCOME_REQUIRED_TYPES.has(type);
}

function stageName(stage: LeadStage | string): string {
  return LEAD_STAGE_LABELS[stage as LeadStage] ?? stage;
}

function outcomeFieldTitle(type: ActivityType | undefined): string {
  return `نتیجهٔ همین ${activityResultNoun(type)}`;
}

function initialNextType(activity: Activity | null): ActivityType {
  if (!activity) return ActivityType.CALL;
  const suggested =
    activity.type === ActivityType.NOTE || activity.type === ActivityType.REMINDER
      ? ActivityType.CALL
      : activity.type;
  return NEXT_TYPE_OPTIONS.includes(suggested) ? suggested : ActivityType.CALL;
}

function initialNextAt(): Date {
  const tomorrow = addDaysKeepTime(new Date(), 1);
  tomorrow.setHours(10, 0, 0, 0);
  return tomorrow;
}

function applyOutcomeSuggestion(
  nextOutcome: string,
  lead: Lead | null,
  setLeadStage: React.Dispatch<React.SetStateAction<LeadStage | "">>,
  setUpdateLeadStage: React.Dispatch<React.SetStateAction<boolean>>,
  setShowStagePicker: React.Dispatch<React.SetStateAction<boolean>>,
) {
  setShowStagePicker(false);
  if (!lead || !nextOutcome) {
    setLeadStage(lead?.stage ?? "");
    setUpdateLeadStage(false);
    return;
  }
  const { resolved, mode } = classifyLeadStageConsequence(
    nextOutcome,
    lead.stage,
  );
  if (resolved && (mode === "advance" || mode === "lost")) {
    setLeadStage(resolved);
    setUpdateLeadStage(true);
  } else {
    setLeadStage(lead.stage);
    setUpdateLeadStage(false);
  }
}

/** Remount on open so form state resets without setState-in-effect. */
export function CompleteActivityDialog(props: CompleteActivityDialogProps) {
  const sessionKey =
    props.open && props.activity ? props.activity.id : "closed";
  return <CompleteActivityForm key={sessionKey} {...props} />;
}

function CompleteActivityForm({
  open,
  activity,
  onOpenChange,
  onComplete,
  onCreateNext,
  onSuccess,
}: CompleteActivityDialogProps) {
  const visitDefault = activity?.type === ActivityType.VISIT;
  const [outcome, setOutcome] = React.useState("");
  const [outcomeNote, setOutcomeNote] = React.useState("");
  const [scheduleNext, setScheduleNext] = React.useState(visitDefault);
  const [nextType, setNextType] = React.useState<ActivityType>(() =>
    visitDefault ? ActivityType.CALL : initialNextType(activity),
  );
  const [nextTitle, setNextTitle] = React.useState(() =>
    visitDefault
      ? POST_VISIT_TITLE
      : defaultNextTitle(initialNextType(activity)),
  );
  const [nextAt, setNextAt] = React.useState<Date>(() =>
    visitDefault ? postVisitNextAt() : initialNextAt(),
  );
  const [activeChip, setActiveChip] = React.useState<ChipKey | null>(
    visitDefault ? "48h" : "tomorrow",
  );
  const [submitting, setSubmitting] = React.useState(false);
  /** Auto-suggestion applied once; unchecking must not be re-forced. */
  const postVisitAutoAppliedRef = React.useRef(visitDefault);

  const [aiPrompt, setAiPrompt] = React.useState("");
  const [aiLoading, setAiLoading] = React.useState(false);
  const [aiAnalysis, setAiAnalysis] = React.useState<AIAnalyzeNoteResponse | null>(null);
  const [showAiAssistant, setShowAiAssistant] = React.useState(true);

  const [linkedLead, setLinkedLead] = React.useState<Lead | null>(null);
  const [leadFetchDone, setLeadFetchDone] = React.useState(!activity?.leadId);
  const [updateLeadStage, setUpdateLeadStage] = React.useState(false);
  const [leadStage, setLeadStage] = React.useState<LeadStage | "">("");
  const [showStagePicker, setShowStagePicker] = React.useState(false);
  const outcomeRef = React.useRef("");

  React.useEffect(() => {
    if (!open || !activity?.leadId) return;
    const id = activity.leadId;
    let cancelled = false;
    void leadService
      .getLeadById(id)
      .then((lead) => {
        if (cancelled) return;
        setLinkedLead(lead);
        if (outcomeRef.current) {
          applyOutcomeSuggestion(
            outcomeRef.current,
            lead,
            setLeadStage,
            setUpdateLeadStage,
            setShowStagePicker,
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLeadFetchDone(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, activity?.leadId]);

  const required = activity ? outcomeRequired(activity.type) : false;
  const leadLoading = Boolean(activity?.leadId) && !leadFetchDone;
  const consequence = classifyLeadStageConsequence(outcome, linkedLead?.stage);
  const applyingLost =
    updateLeadStage && leadStage === FollowUpStatus.LOST;

  const applyPostVisitSuggestion = React.useCallback(() => {
    setScheduleNext(true);
    setNextType(ActivityType.CALL);
    setNextTitle(POST_VISIT_TITLE);
    setNextAt(postVisitNextAt());
    setActiveChip("48h");
    postVisitAutoAppliedRef.current = true;
  }, []);

  const applyChip = (chip: (typeof SCHEDULE_CHIPS)[number]) => {
    const d = chip.hours
      ? new Date(Date.now() + chip.hours * 60 * 60 * 1000)
      : addDaysKeepTime(new Date(), chip.days ?? 1);
    if (!chip.hours) {
      d.setHours(nextAt.getHours(), nextAt.getMinutes(), 0, 0);
    }
    setNextAt(d);
    setActiveChip(chip.key);
    setScheduleNext(true);
  };

  const handleAnalyzeWithAI = async () => {
    if (!aiPrompt.trim()) {
      toast.error("لطفاً ابتدا یادداشت یا توضیح پیگیری را بنویسید");
      return;
    }
    setAiLoading(true);
    try {
      const res = await analyzeActivityNote({
        activityType: activity?.type || "CALL",
        rawNote: aiPrompt.trim(),
        currentLeadStage: linkedLead?.stage,
        customerName: activity?.title,
      });
      setAiAnalysis(res);

      if (res.outcome) {
        outcomeRef.current = res.outcome;
        setOutcome(res.outcome);
        applyOutcomeSuggestion(
          res.outcome,
          linkedLead,
          setLeadStage,
          setUpdateLeadStage,
          setShowStagePicker,
        );
      }
      if (res.outcomeNote) {
        setOutcomeNote(res.outcomeNote);
      }
      if (res.suggestedLeadStage) {
        setLeadStage(res.suggestedLeadStage as LeadStage);
        setUpdateLeadStage(true);
      }
      if (res.nextActivity?.shouldSchedule) {
        setScheduleNext(true);
        if (res.nextActivity.type) {
          setNextType(res.nextActivity.type as ActivityType);
        }
        if (res.nextActivity.title) {
          setNextTitle(res.nextActivity.title);
        }
        const days = res.nextActivity.suggestedDays || 1;
        const d = addDaysKeepTime(new Date(), days);
        const hour = res.nextActivity.suggestedHour || 11;
        d.setHours(hour, 0, 0, 0);
        setNextAt(d);
        setActiveChip(
          days === 1
            ? "tomorrow"
            : days === 2 || days === 3
              ? "3days"
              : days === 7
                ? "week"
                : null,
        );
      } else if (res.nextActivity && !res.nextActivity.shouldSchedule) {
        setScheduleNext(false);
      }
      toast.success("اطلاعات خروجی و پیگیری با هوش مصنوعی تنظیم شد");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? `خطا در تحلیل هوش مصنوعی: ${err.message}`
          : "تحلیل هوش مصنوعی ناموفق بود",
      );
    } finally {
      setAiLoading(false);
    }
  };

  const postVisitSuggested = isPostVisitCase(activity, outcome);

  const handleConfirm = async () => {
    if (!activity) return;
    if (required && !outcome) {
      toast.error("لطفاً نتیجهٔ این فعالیت را انتخاب کنید");
      return;
    }
    if (scheduleNext) {
      if (!nextTitle.trim()) {
        toast.error("عنوان پیگیری بعدی را وارد کنید");
        return;
      }
      if (!nextAt || Number.isNaN(nextAt.getTime())) {
        toast.error("زمان پیگیری بعدی نامعتبر است");
        return;
      }
      if (nextAt.getTime() <= Date.now()) {
        toast.error("زمان پیگیری بعدی باید در آینده باشد");
        return;
      }
    }
    if (updateLeadStage && activity.leadId && !leadStage) {
      toast.error("مرحلهٔ لید را انتخاب کنید");
      return;
    }

    setSubmitting(true);
    const completedAt = new Date().toISOString();
    try {
      const updated = await onComplete(activity.id, {
        status: ActivityStatus.COMPLETED,
        completedAt,
        ...(outcome ? { outcome } : {}),
        ...(outcomeNote.trim() ? { outcomeNote: outcomeNote.trim() } : {}),
      });

      let next: Activity | undefined;
      if (scheduleNext && onCreateNext) {
        next = await onCreateNext({
          customerId: activity.customerId,
          type: nextType,
          title: nextTitle.trim(),
          description:
            postVisitSuggested && nextType === ActivityType.CALL
              ? POST_VISIT_DESCRIPTION
              : "",
          status: ActivityStatus.PENDING,
          scheduledAt: nextAt.toISOString(),
          completedAt: null,
          consultantId: activity.consultantId,
          requireSuperAdmin: false,
          ...(activity.leadId ? { leadId: activity.leadId } : {}),
          ...(activity.propertyId ? { propertyId: activity.propertyId } : {}),
          ...(activity.dealId ? { dealId: activity.dealId } : {}),
          ...(activity.secondaryCustomerId ? { secondaryCustomerId: activity.secondaryCustomerId } : {}),
          ...(activity.secondPartyRole ? { secondPartyRole: activity.secondPartyRole } : {}),
        });
      }

      let leadUpdated: Lead | undefined;
      if (activity.leadId && (updateLeadStage || scheduleNext)) {
        const patch: UpdateLeadInput = {};
        if (updateLeadStage && leadStage) {
          patch.stage = leadStage;
          patch.closedAt =
            leadStage === FollowUpStatus.CLOSED ||
            leadStage === FollowUpStatus.LOST
              ? new Date().toISOString()
              : null;
        }
        if (scheduleNext) {
          patch.nextContactAt = nextAt.toISOString();
        }
        if (Object.keys(patch).length > 0) {
          try {
            leadUpdated = await leadService.updateLead(activity.leadId, patch);
          } catch (err) {
            toast.warning(
              err instanceof Error
                ? `فعالیت ثبت شد؛ به‌روزرسانی لید ناموفق: ${err.message}`
                : "فعالیت ثبت شد؛ به‌روزرسانی لید ناموفق بود",
            );
          }
        }
      }

      toast.success(
        next
          ? "فعالیت تکمیل شد و پیگیری بعدی ثبت گردید"
          : "فعالیت به‌عنوان تکمیل‌شده علامت‌گذاری شد",
      );
      onSuccess?.({ updated, next, lead: leadUpdated });
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "تکمیل فعالیت ناموفق بود",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="flex max-h-[min(76vh,calc(100dvh-7.5rem))] w-full sm:w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <ResponsiveDialogHeader className="shrink-0 gap-1.5 px-4 pt-4 pe-12 sm:gap-2 sm:px-5 sm:pt-5">
          <ResponsiveDialogTitle className="flex items-center gap-2 text-sm sm:text-base">
            <CheckCircle2Icon className="size-4 shrink-0 text-success sm:size-5" />
            تکمیل فعالیت
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription className="text-xs sm:text-sm">
            {activity
              ? `نتیجهٔ «${activity.title}» را ثبت کنید و در صورت نیاز پیگیری بعدی بسازید.`
              : "نتیجه و پیگیری بعدی را مشخص کنید."}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3 sm:px-5 sm:py-4">
          {activity ? (
            <p className="rounded-lg bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground sm:text-sm">
              نوع:{" "}
              <span className="font-medium text-foreground">
                {ACTIVITY_TYPE_LABELS[activity.type]}
              </span>
              {required ? (
                <span className="ms-2 text-amber-700 dark:text-amber-300">
                  (انتخاب نتیجه الزامی است)
                </span>
              ) : (
                <span className="ms-2">(نتیجه اختیاری است)</span>
              )}
            </p>
          ) : null}

          {/* دستیار هوشمند ثبت خروجی با هوش مصنوعی */}
          <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-3 sm:p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <SparklesIcon className="size-4 text-primary shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-foreground">
                  دستیار هوشمند استخراج خروجی (AI)
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="md:h-7 text-xs text-primary hover:text-primary hover:bg-primary/10"
                onClick={() => setShowAiAssistant((prev) => !prev)}
              >
                {showAiAssistant ? "مخفی کردن" : "نوشتن یادداشت آزاد / ویس"}
              </Button>
            </div>

            {showAiAssistant ? (
              <div className="space-y-2">
                <Textarea
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="گزارش مکالمه یا صوت پیاده‌شده را بنویسید (مثلاً: با مشتری صحبت کردم، آپارتمان ۱۲۰ متری حافظ رو پسندید، فردا ساعت ۵ عصر قرار بازدید گذاشتیم)..."
                  rows={2}
                  className="bg-background text-xs sm:text-sm resize-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={aiLoading || !aiPrompt.trim()}
                    onClick={handleAnalyzeWithAI}
                    className="md:h-8 gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    {aiLoading ? (
                      <Loader2Icon className="size-3.5 animate-spin" />
                    ) : (
                      <SparklesIcon className="size-3.5" />
                    )}
                    {aiLoading ? "در حال تحلیل و تنظیم..." : "تحلیل و تکمیل خودکار فرم"}
                  </Button>
                  {aiAnalysis?.stageReason ? (
                    <span
                      className="text-[11px] text-muted-foreground bg-background/60 px-2 py-0.5 rounded border border-border/50 truncate max-w-[240px]"
                      title={aiAnalysis.stageReason}
                    >
                      {aiAnalysis.stageReason}
                    </span>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                می‌توانید گزارش آزاد خود را بنویسید تا نتیجه، یادداشت اداری، مرحله لید و پیگیری بعدی خودکار استخراج شوند.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="complete-outcome">
              {outcomeFieldTitle(activity?.type)}{" "}
              {required ? <span className="text-destructive">*</span> : null}
            </Label>
            <Select
              value={outcome || null}
              onValueChange={(v) => {
                const next = v ?? "";
                outcomeRef.current = next;
                setOutcome(next);
                applyOutcomeSuggestion(
                  next,
                  linkedLead,
                  setLeadStage,
                  setUpdateLeadStage,
                  setShowStagePicker,
                );
                if (
                  next === ActivityOutcome.VISIT_DONE &&
                  !scheduleNext &&
                  !postVisitAutoAppliedRef.current
                ) {
                  applyPostVisitSuggestion();
                }
              }}
              items={OUTCOME_OPTIONS.map((o) => ({
                value: o,
                label: ACTIVITY_OUTCOME_LABELS[o],
              }))}
            >
              <SelectTrigger id="complete-outcome" className="w-full">
                <SelectValue placeholder="انتخاب نتیجه…" />
              </SelectTrigger>
              <SelectContent>
                {OUTCOME_OPTIONS.map((o) => (
                  <SelectItem key={o} value={o}>
                    {ACTIVITY_OUTCOME_LABELS[o]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="complete-outcome-note">یادداشت نتیجه (اختیاری)</Label>
            <Textarea
              id="complete-outcome-note"
              value={outcomeNote}
              onChange={(e) => setOutcomeNote(e.target.value)}
              placeholder="مثلاً: مشتری بودجه را تا هفتهٔ بعد تأیید می‌کند…"
              rows={2}
              className="resize-none"
            />
          </div>

          {activity?.leadId ? (
            <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-3.5 sm:p-4">
              <div className="text-sm">
                <p className="font-medium text-foreground">لید مرتبط</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {leadLoading
                    ? "در حال بارگذاری لید…"
                    : linkedLead
                      ? formatLeadShortLabel(linkedLead)
                      : "لید مرتبط با این پیگیری"}
                </p>
              </div>

              {linkedLead && outcome ? (
                <LeadStageConsequence
                  currentStage={linkedLead.stage}
                  mode={consequence.mode}
                  suggestedStage={consequence.resolved}
                  leadStage={leadStage}
                  updateLeadStage={updateLeadStage}
                  showStagePicker={showStagePicker}
                  applyingLost={applyingLost}
                  onKeepCurrent={() => {
                    setUpdateLeadStage(false);
                    setShowStagePicker(false);
                    setLeadStage(linkedLead.stage);
                  }}
                  onApplySuggested={() => {
                    if (consequence.resolved) {
                      setLeadStage(consequence.resolved);
                    }
                    setUpdateLeadStage(true);
                    setShowStagePicker(false);
                  }}
                  onPickOther={() => {
                    setShowStagePicker(true);
                    setUpdateLeadStage(true);
                    if (!leadStage) setLeadStage(linkedLead.stage);
                  }}
                  onStageChange={(stage) => {
                    setLeadStage(stage);
                    setUpdateLeadStage(true);
                  }}
                />
              ) : linkedLead ? (
                <p className="text-xs text-muted-foreground">
                  بعد از انتخاب نتیجه، اثر آن روی قیف نشان داده می‌شود.
                </p>
              ) : null}

              {scheduleNext ? (
                <p className="text-xs text-muted-foreground">
                  زمان پیگیری بعدی روی فیلد «تماس بعدی» لید هم ذخیره می‌شود.
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-3 rounded-xl border border-border/80 p-3.5 sm:p-4">
            {postVisitSuggested ? (
              <p className="rounded-lg border border-amber-400/40 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                پیشنهاد بعد از بازدید: یک تماس حدود ۴۸ ساعت بعد برای همین مشتری
                {activity?.leadId ? " و همان لید" : ""}
                {activity?.dealId ? " و همان معامله" : ""} — ریتم توصیه‌شدهٔ
                پیگیری بعد از بازدید. اگر زمان دیگری دارید یا نمی‌خواهید، تیک را
                بردارید.
              </p>
            ) : null}
            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
              <Checkbox
                checked={scheduleNext}
                onCheckedChange={(v) => setScheduleNext(Boolean(v))}
                className="mt-0.5"
              />
              <span>
                <span className="font-medium text-foreground">
                  زمان‌بندی پیگیری بعدی
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  یک فعالیت جدید در وضعیت «در انتظار» برای همین مشتری
                  {activity?.leadId ? " و همان لید" : ""}
                  {activity?.dealId ? " و همان معامله" : ""} ساخته می‌شود.
                </span>
              </span>
            </label>

            {scheduleNext ? (
              <div className="space-y-3 ps-7">
                <div className="flex flex-wrap gap-1.5">
                  {SCHEDULE_CHIPS.map((chip) => (
                    <Button
                      key={chip.key}
                      type="button"
                      size="sm"
                      variant={activeChip === chip.key ? "default" : "outline"}
                      className={cn("md:h-7 px-3 md:px-2.5 text-xs")}
                      onClick={() => applyChip(chip)}
                    >
                      {chip.label}
                    </Button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <Label>زمان پیگیری</Label>
                  <DateTimePicker
                    value={nextAt}
                    onChange={(date) => {
                      setNextAt(date);
                      setActiveChip(null);
                    }}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="complete-next-type">نوع</Label>
                    <Select
                      value={nextType}
                      onValueChange={(v) => {
                        const t = (v as ActivityType) || ActivityType.CALL;
                        setNextType(t);
                        setNextTitle((prev) =>
                          !prev.trim() ||
                          prev.startsWith("پیگیری بعدی") ||
                          prev === POST_VISIT_TITLE
                            ? t === ActivityType.CALL && postVisitSuggested
                              ? POST_VISIT_TITLE
                              : defaultNextTitle(t)
                            : prev,
                        );
                      }}
                      items={NEXT_TYPE_OPTIONS.map((t) => ({
                        value: t,
                        label: ACTIVITY_TYPE_LABELS[t],
                      }))}
                    >
                      <SelectTrigger id="complete-next-type" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {NEXT_TYPE_OPTIONS.map((t) => (
                          <SelectItem key={t} value={t}>
                            {ACTIVITY_TYPE_LABELS[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-1">
                    <Label htmlFor="complete-next-title">عنوان</Label>
                    <Input
                      id="complete-next-title"
                      value={nextTitle}
                      onChange={(e) => setNextTitle(e.target.value)}
                      placeholder="عنوان پیگیری بعدی"
                    />
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <ResponsiveDialogFooter className="mx-0 mb-0 shrink-0 gap-2 rounded-b-xl px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:mx-0 sm:mb-0 sm:px-5 sm:py-4">
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            انصراف
          </Button>
          <Button
            type="button"
            disabled={submitting || !activity || (required && !outcome)}
            onClick={() => void handleConfirm()}
          >
            {submitting ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                در حال ثبت…
              </>
            ) : (
              "تأیید و تکمیل"
            )}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function ConsequenceAction({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="link"
      size="xs"
      className="h-auto px-0 text-xs"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function StageSelect({
  value,
  onChange,
}: {
  value: LeadStage | "";
  onChange: (stage: LeadStage) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="complete-lead-stage">مرحلهٔ دیگر</Label>
      <Select
        value={value || null}
        onValueChange={(v) => {
          if (v) onChange(v as LeadStage);
        }}
        items={LEAD_STAGE_OPTIONS.map((s) => ({
          value: s,
          label: LEAD_STAGE_LABELS[s],
        }))}
      >
        <SelectTrigger id="complete-lead-stage" className="w-full">
          <SelectValue placeholder="انتخاب مرحله…" />
        </SelectTrigger>
        <SelectContent>
          {LEAD_STAGE_OPTIONS.map((s) => (
            <SelectItem key={s} value={s}>
              {LEAD_STAGE_LABELS[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function LeadStageConsequence({
  currentStage,
  mode,
  suggestedStage,
  leadStage,
  updateLeadStage,
  showStagePicker,
  applyingLost,
  onKeepCurrent,
  onApplySuggested,
  onPickOther,
  onStageChange,
}: {
  currentStage: LeadStage;
  mode: LeadStageConsequenceMode;
  suggestedStage: LeadStage | null;
  leadStage: LeadStage | "";
  updateLeadStage: boolean;
  showStagePicker: boolean;
  applyingLost: boolean;
  onKeepCurrent: () => void;
  onApplySuggested: () => void;
  onPickOther: () => void;
  onStageChange: (stage: LeadStage) => void;
}) {
  const currentLabel = stageName(currentStage);
  const targetLabel = leadStage ? stageName(leadStage) : null;
  const suggestedLabel = suggestedStage ? stageName(suggestedStage) : null;

  if (mode === "no_change") {
    return (
      <p className="text-sm text-foreground">
        مرحلهٔ قیف عوض نمی‌شود (همچنان:{" "}
        <span className="font-semibold">{currentLabel}</span>).
      </p>
    );
  }

  if (mode === "stagnant") {
    return (
      <p className="text-sm text-foreground">
        مرحله جلوتر نمی‌رود (همچنان:{" "}
        <span className="font-semibold">{currentLabel}</span>).
      </p>
    );
  }

  const canOverride = mode === "advance" || mode === "lost";
  const showingArrow =
    updateLeadStage && targetLabel && targetLabel !== currentLabel;

  return (
    <div className="space-y-2.5">
      {applyingLost ? (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
          <p>
            این لید به{" "}
            <span className="font-semibold">
              {stageName(FollowUpStatus.LOST)}
            </span>{" "}
            می‌رود و از قیف فعال خارج می‌شود.
          </p>
        </div>
      ) : showingArrow ? (
        <p className="text-sm text-foreground">
          جایگاه این تقاضا در قیف:{" "}
          <span className="font-semibold">
            {currentLabel} → {targetLabel}
          </span>
        </p>
      ) : (
        <p className="text-sm text-foreground">
          مرحلهٔ قیف عوض نمی‌شود (همچنان:{" "}
          <span className="font-semibold">{currentLabel}</span>).
        </p>
      )}

      {mode === "lost" ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={applyingLost && !showStagePicker ? "default" : "outline"}
            onClick={onApplySuggested}
          >
            تأیید همین
          </Button>
          <Button
            type="button"
            size="sm"
            variant={!updateLeadStage ? "secondary" : "outline"}
            onClick={onKeepCurrent}
          >
            مرحله را عوض نکن
          </Button>
          {canOverride ? (
            <Button
              type="button"
              size="sm"
              variant={showStagePicker ? "secondary" : "ghost"}
              onClick={onPickOther}
            >
              مرحلهٔ دیگر
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {updateLeadStage ? (
            <ConsequenceAction onClick={onKeepCurrent}>
              مرحله را عوض نکن
            </ConsequenceAction>
          ) : (
            <ConsequenceAction onClick={onApplySuggested}>
              اعمال پیشنهاد
              {suggestedLabel ? ` (${currentLabel} → ${suggestedLabel})` : ""}
            </ConsequenceAction>
          )}
          {canOverride ? (
            <ConsequenceAction onClick={onPickOther}>
              مرحلهٔ دیگر
            </ConsequenceAction>
          ) : null}
        </div>
      )}

      {showStagePicker ? (
        <StageSelect value={leadStage} onChange={onStageChange} />
      ) : null}
    </div>
  );
}
