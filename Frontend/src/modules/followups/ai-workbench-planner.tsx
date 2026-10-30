"use client";

/**
 * AI Workbench Daily Planner (Phase 2):
 * Analyzes pending & overdue activities in consultant's workbench,
 * providing:
 *  1. Day executive summary
 *  2. Timeline blocks (morning calls vs afternoon visits)
 *  3. Intelligent priority scoring & Next Best Action
 */

import * as React from "react";
import {
  CalendarClockIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronUpIcon,
  FlameIcon,
  Loader2Icon,
  RotateCwIcon,
  SparklesIcon,
  ZapIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  prioritizeWorkbenchActivities,
  type AIPrioritizedActivityItem,
  type AIWorkbenchPrioritizeResponse,
} from "@/services/activity-service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useActivityStore } from "@/store/activity-store";
import { isOverdue, resolveTargetRescheduleIso } from "./date-utils";

export interface AIWorkbenchPlannerProps {
  consultantId?: string;
  onPrioritized?: (data: AIWorkbenchPrioritizeResponse | null) => void;
  onRescheduleActivity?: (activityId: string, targetIso: string) => void;
  className?: string;
}

export function AIWorkbenchPlanner({
  consultantId,
  onPrioritized,
  onRescheduleActivity,
  className,
}: AIWorkbenchPlannerProps) {
  const activities = useActivityStore((s) => s.activities);
  const [rescheduledIds, setRescheduledIds] = React.useState<Set<string>>(new Set());

  // Keep rescheduledIds in sync if an activity is reverted back to overdue (e.g. via Undo toast)
  React.useEffect(() => {
    setRescheduledIds((prev) => {
      let changed = false;
      const next = new Set(prev);
      for (const id of next) {
        const act = activities.find((a) => a.id === id);
        if (act && isOverdue(act)) {
          next.delete(id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [activities]);

  const [loading, setLoading] = React.useState(false);
  const [data, setData] = React.useState<AIWorkbenchPrioritizeResponse | null>(null);
  const [expanded, setExpanded] = React.useState(true);

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const res = await prioritizeWorkbenchActivities(consultantId);
      setData(res);
      onPrioritized?.(res);
      toast.success("برنامه کاری و اولویت‌بندی هوشمند امروز آماده شد");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? `خطا در اولویت‌بندی هوشمند: ${err.message}`
          : "اولویت‌بندی هوشمند کارتابل ناموفق بود",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setData(null);
    onPrioritized?.(null);
  };

  return (
    <div
      className={cn(
        "rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/[0.08] via-primary/[0.03] to-background p-4 sm:p-5 shadow-sm space-y-4",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-inner">
            <SparklesIcon className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-heading text-sm font-semibold sm:text-base text-foreground">
                برنامه‌ریزی هوشمند روز و اولویت‌بندی کارتابل (AI)
              </h3>
              <Badge variant="outline" className="border-primary/30 text-primary text-[10px] py-0 px-1.5 font-normal">
                فاز ۲
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              ترتیب بهینه انجام پیگیری‌ها بر اساس فوریت معامله، مرحله لید و ساعات طلایی تماس و بازدید
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!data ? (
            <Button
              type="button"
              size="sm"
              disabled={loading}
              onClick={handleAnalyze}
              className="gap-2 text-xs bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
            >
              {loading ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                <SparklesIcon className="size-4" />
              )}
              {loading ? "در حال تحلیل و چیدمان برنامه..." : "چیدمان و اولویت‌بندی هوشمند کارها"}
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={handleAnalyze}
                className="h-8 gap-1.5 text-xs"
                title="تحلیل مجدد کارتابل"
              >
                <RotateCwIcon className={cn("size-3.5", loading && "animate-spin")} />
                به‌روزرسانی
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setExpanded((prev) => !prev)}
                className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                {expanded ? (
                  <>
                    بستن جزئیات
                    <ChevronUpIcon className="size-3.5" />
                  </>
                ) : (
                  <>
                    نمایش برنامه
                    <ChevronDownIcon className="size-3.5" />
                  </>
                )}
              </Button>
            </>
          )}
        </div>
      </div>

      {data && expanded ? (
        <div className="space-y-4 pt-1 border-t border-border/40">
          {/* Executive Summary */}
          {data.summary ? (
            <div className="rounded-xl bg-background/80 border border-primary/20 p-3 sm:p-3.5 text-xs sm:text-sm text-foreground/90 leading-relaxed shadow-xs flex items-start gap-2.5">
              <ZapIcon className="size-4 text-primary shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-primary">خلاصه روز کاری مشاور: </span>
                {data.summary}
              </div>
            </div>
          ) : null}

          {/* Daily Timeline */}
          {data.dailyTimeline && data.dailyTimeline.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <CalendarClockIcon className="size-3.5" />
                <span>برنامه زمان‌بندی ساعات کاری امروز (Timeline):</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {data.dailyTimeline.map((block, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-border/60 bg-background/60 p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-foreground">{block.title}</span>
                      <Badge variant="secondary" className="text-[10px] px-2 py-0">
                        {block.timeSlot}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground text-[11px] leading-normal">
                      {block.focusDescription}
                    </p>
                    {block.activityIds && block.activityIds.length > 0 ? (
                      <div className="text-[10px] text-primary pt-1">
                        تعداد کارهای پیشنهادی این بازه: {block.activityIds.length} مورد
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Top critical / high priority actions highlight */}
          {data.prioritizedActivities && data.prioritizedActivities.length > 0 ? (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <FlameIcon className="size-3.5 text-rose-500" />
                <span>اقدامات پیشنهادی با بالاترین حساسیت (Next Best Actions):</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {data.prioritizedActivities.slice(0, 3).map((item) => {
                  const matchingAct = activities.find((a) => a.id === item.activityId);
                  const isItemOverdue = matchingAct ? isOverdue(matchingAct) : false;
                  const alreadyRescheduled = rescheduledIds.has(item.activityId) || !isItemOverdue;

                  return (
                    <div
                      key={item.activityId}
                      className={cn(
                        "rounded-lg border p-2.5 text-xs space-y-1 bg-background",
                        item.priority === "CRITICAL"
                          ? "border-rose-400/40 bg-rose-500/[0.03]"
                          : item.priority === "HIGH"
                            ? "border-amber-400/40 bg-amber-500/[0.03]"
                            : "border-border/60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] px-1.5 py-0",
                            item.priority === "CRITICAL"
                              ? "border-rose-500 text-rose-600 dark:text-rose-400 bg-rose-500/10 font-bold"
                              : item.priority === "HIGH"
                                ? "border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-500/10"
                                : "border-muted text-muted-foreground",
                          )}
                        >
                          {item.priority === "CRITICAL"
                            ? "فوری و حیاتی"
                            : item.priority === "HIGH"
                              ? "اولویت بالا"
                              : "عادی"}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          امتیاز: {item.score}
                        </span>
                      </div>
                      <p className="text-foreground font-medium text-[11px] line-clamp-1" title={item.reason}>
                        {item.reason}
                      </p>
                      <p className="text-[11px] text-muted-foreground leading-tight line-clamp-2">
                        <span className="font-semibold text-primary">اقدام: </span>
                        {item.suggestedAction}
                      </p>
                      {item.suggestedTimeSlot ? (
                        <div className="text-[10px] text-muted-foreground/80 pt-0.5">
                          ساعت پیشنهادی: {item.suggestedTimeSlot}
                        </div>
                      ) : null}
                      {onRescheduleActivity && !alreadyRescheduled ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRescheduledIds((prev) => new Set(prev).add(item.activityId));
                            const targetIso = resolveTargetRescheduleIso(
                              item.suggestedScheduledAt,
                              item.suggestedTimeSlot,
                            );
                            onRescheduleActivity(item.activityId, targetIso);
                          }}
                          className="h-6 w-full text-[10px] gap-1 px-2 border-primary/30 text-primary hover:bg-primary/10 hover:text-primary mt-1 font-medium"
                          title="انتقال سریع فعالیت به زمان پیشنهادی هوش مصنوعی"
                        >
                          <CalendarClockIcon className="size-3 text-primary" />
                          <span>
                            انتقال به {item.suggestedTimeSlot ? item.suggestedTimeSlot.split("-")[0]?.trim() || item.suggestedTimeSlot : "ساعت پیشنهادی"}
                          </span>
                        </Button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
