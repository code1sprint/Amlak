"use client";

import * as React from "react";
import {
  BarChart3Icon,
  Building2Icon,
  CalendarClockIcon,
  CircleCheckIcon,
  FileCheck2Icon,
  HandshakeIcon,
  LoaderCircleIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";

import {
  Trace,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";
import { cn } from "@/lib/utils";
import type { AssistantStreamEvent } from "@/services/assistant-service";

type ToolMeta = {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
};

const TOOL_META: Record<string, ToolMeta> = {
  search_properties: {
    label: "جستجو در فایل‌های املاک…",
    icon: Building2Icon,
    colorClass: "text-sky-600 dark:text-sky-400",
  },
  get_property: {
    label: "دریافت جزئیات فایل ملک…",
    icon: Building2Icon,
    colorClass: "text-sky-600 dark:text-sky-400",
  },
  semantic_search_properties: {
    label: "جستجوی هوشمند و معنایی املاک…",
    icon: Building2Icon,
    colorClass: "text-sky-600 dark:text-sky-400",
  },
  match_lead_properties: {
    label: "تطبیق فایل‌های مناسب با لید…",
    icon: Building2Icon,
    colorClass: "text-sky-600 dark:text-sky-400",
  },
  propose_create_property: {
    label: "آماده‌سازی کارت ثبت فایل ملک…",
    icon: FileCheck2Icon,
    colorClass: "text-sky-600 dark:text-sky-400",
  },
  propose_update_property: {
    label: "آماده‌سازی کارت ویرایش فایل ملک…",
    icon: FileCheck2Icon,
    colorClass: "text-sky-600 dark:text-sky-400",
  },
  propose_delete_property: {
    label: "آماده‌سازی کارت حذف فایل ملک…",
    icon: FileCheck2Icon,
    colorClass: "text-amber-600 dark:text-amber-400",
  },
  search_leads: {
    label: "جستجوی سرنخ‌ها و متقاضیان…",
    icon: UsersIcon,
    colorClass: "text-amber-600 dark:text-amber-400",
  },
  get_lead: {
    label: "دریافت جزئیات لید…",
    icon: UsersIcon,
    colorClass: "text-amber-600 dark:text-amber-400",
  },
  propose_create_lead: {
    label: "آماده‌سازی کارت ثبت لید جدید…",
    icon: FileCheck2Icon,
    colorClass: "text-amber-600 dark:text-amber-400",
  },
  propose_update_lead: {
    label: "آماده‌سازی کارت ویرایش لید…",
    icon: FileCheck2Icon,
    colorClass: "text-amber-600 dark:text-amber-400",
  },
  search_customers: {
    label: "جستجوی مشتریان…",
    icon: UsersIcon,
    colorClass: "text-amber-600 dark:text-amber-400",
  },
  get_customer: {
    label: "دریافت اطلاعات مشتری…",
    icon: UsersIcon,
    colorClass: "text-amber-600 dark:text-amber-400",
  },
  propose_create_customer: {
    label: "آماده‌سازی کارت ایجاد مشتری…",
    icon: FileCheck2Icon,
    colorClass: "text-amber-600 dark:text-amber-400",
  },
  propose_update_customer: {
    label: "آماده‌سازی کارت ویرایش مشتری…",
    icon: FileCheck2Icon,
    colorClass: "text-amber-600 dark:text-amber-400",
  },
  propose_delete_customer: {
    label: "آماده‌سازی کارت حذف مشتری…",
    icon: FileCheck2Icon,
    colorClass: "text-amber-600 dark:text-amber-400",
  },
  search_activities: {
    label: "بررسی پیگیری‌ها و تماس‌ها…",
    icon: CalendarClockIcon,
    colorClass: "text-indigo-600 dark:text-indigo-400",
  },
  list_overdue_followups: {
    label: "بررسی پیگیری‌های عقب‌افتاده و لیدهای بی‌تماس…",
    icon: CalendarClockIcon,
    colorClass: "text-indigo-600 dark:text-indigo-400",
  },
  propose_create_activity: {
    label: "آماده‌سازی کارت ثبت پیگیری…",
    icon: FileCheck2Icon,
    colorClass: "text-indigo-600 dark:text-indigo-400",
  },
  propose_update_activity: {
    label: "آماده‌سازی کارت ویرایش پیگیری…",
    icon: FileCheck2Icon,
    colorClass: "text-indigo-600 dark:text-indigo-400",
  },
  propose_delete_activity: {
    label: "آماده‌سازی کارت حذف پیگیری…",
    icon: FileCheck2Icon,
    colorClass: "text-indigo-600 dark:text-indigo-400",
  },
  search_deals: {
    label: "جستجوی پرونده معاملات…",
    icon: HandshakeIcon,
    colorClass: "text-emerald-600 dark:text-emerald-400",
  },
  get_deal: {
    label: "دریافت جزئیات معامله…",
    icon: HandshakeIcon,
    colorClass: "text-emerald-600 dark:text-emerald-400",
  },
  propose_transition_deal: {
    label: "آماده‌سازی کارت تغییر وضعیت معامله…",
    icon: HandshakeIcon,
    colorClass: "text-emerald-600 dark:text-emerald-400",
  },
  get_crm_summary: {
    label: "محاسبه آمار و جمع‌بندی کلی CRM…",
    icon: BarChart3Icon,
    colorClass: "text-purple-600 dark:text-purple-400",
  },
  get_staff_performance: {
    label: "استخراج گزارش عملکرد مشاوران (KPI)…",
    icon: BarChart3Icon,
    colorClass: "text-purple-600 dark:text-purple-400",
  },
  search_staff: {
    label: "جستجوی مشاوران و پرسنل…",
    icon: UsersIcon,
    colorClass: "text-purple-600 dark:text-purple-400",
  },
};

export function formatStreamEventLabel(ev: AssistantStreamEvent): string {
  if (ev.type === "tool" && ev.tool && TOOL_META[ev.tool]) {
    return TOOL_META[ev.tool].label;
  }
  return (ev.message || "در حال پردازش…").replace(/\.\.\.$/, "…");
}

export function LiveExecutionPipeline({
  events,
}: {
  events: AssistantStreamEvent[];
}) {
  const [elapsed, setElapsed] = React.useState(1);

  React.useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsed(Math.max(1, Math.floor((Date.now() - start) / 1000)));
    }, 250);
    return () => clearInterval(timer);
  }, []);

  const steps = React.useMemo(() => {
    const list: { label: string; tool?: string; type: string }[] = [];
    for (const ev of events) {
      if (ev.type !== "status" && ev.type !== "tool") continue;
      const label = formatStreamEventLabel(ev);
      const existingIdx = list.findIndex((s) => s.label === label);
      if (existingIdx !== -1) {
        if (ev.type === "status") {
          // Move repeated status (e.g. "در حال جمع‌بندی پاسخ…") to the end instead of duplicating
          list.splice(existingIdx, 1);
          list.push({ label, tool: ev.tool, type: ev.type });
        }
        continue;
      }
      list.push({ label, tool: ev.tool, type: ev.type });
    }
    if (list.length === 0) {
      list.push({ label: "در حال تحلیل درخواست…", type: "status" });
    }
    return list;
  }, [events]);

  const lastToolEvent = [...events].reverse().find((e) => e.type === "tool" && e.tool);
  const meta = (lastToolEvent?.tool && TOOL_META[lastToolEvent.tool]) || {
    label: "در حال تحلیل درخواست…",
    icon: SparklesIcon,
    colorClass: "text-primary",
  };
  const HeaderIcon = meta.icon;

  return (
    <div className="flex justify-end">
      <div className="w-fit max-w-[95%] sm:max-w-[85%] rounded-2xl border border-border/60 bg-muted/70 px-4 py-3 shadow-xs transition-all duration-300">
        <div className="mb-2.5 flex items-center justify-between gap-6 border-b border-border/40 pb-2">
          <div className="flex items-center gap-2">
            <HeaderIcon className={cn("size-4 animate-pulse shrink-0", meta.colorClass)} />
            <span className="text-xs font-semibold text-foreground whitespace-nowrap">
              {steps[steps.length - 1]?.label ?? "در حال پردازش…"}
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground tabular-nums shrink-0 whitespace-nowrap">
            {elapsed} ثانیه
          </span>
        </div>

        <Trace className="w-full space-y-1.5">
          {steps.map((step, idx) => {
            const isRunning = idx === steps.length - 1;
            return (
              <TraceLine
                key={`${idx}-${step.label}`}
                status={isRunning ? "running" : undefined}
                className={cn(
                  "text-xs transition-colors duration-200",
                  isRunning ? "text-foreground font-medium" : "text-muted-foreground",
                )}
              >
                <TraceIcon>
                  {isRunning ? (
                    <LoaderCircleIcon className="size-3.5 animate-spin text-primary" />
                  ) : (
                    <CircleCheckIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  )}
                </TraceIcon>
                <TraceTitle className="leading-snug">{step.label}</TraceTitle>
              </TraceLine>
            );
          })}
        </Trace>
      </div>
    </div>
  );
}
