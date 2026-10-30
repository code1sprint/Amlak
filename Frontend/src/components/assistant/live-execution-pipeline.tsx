"use client";

import * as React from "react";
import {
  BarChart3Icon,
  Building2Icon,
  CalendarClockIcon,
  CircleCheckIcon,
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

export interface PipelineCategory {
  type: "properties" | "kpi" | "activities" | "leads" | "deals" | "general";
  headerTitle: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
  steps: string[];
}

function normalizeFa(text: string): string {
  return text
    .replace(/[\u200c\u200b]/g, " ")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .toLowerCase();
}

export function getPipelineForPrompt(prompt: string): PipelineCategory {
  const norm = " " + normalizeFa(prompt) + " ";

  const testRoot = (...roots: string[]) => {
    return roots.some((r) => {
      const pattern = new RegExp(
        `(?:^|[^\\u0600-\\u06FF\\w])${r}(?:ها|های|ان|ات|ی|ه|هایمان|هایتان|هاش|مند|مندی)?(?:[^\\u0600-\\u06FF\\w]|$)`,
        "i"
      );
      return pattern.test(norm);
    });
  };

  // 1. Consultant Performance & KPI
  if (
    testRoot("عملکرد", "کارنامه", "kpi", "شاخص", "بازدهی", "امتیاز", "مشاور", "پرسنل", "همکار") ||
    norm.includes("کی پی آی") ||
    norm.includes("ارزیابی مشاور")
  ) {
    return {
      type: "kpi",
      headerTitle: "تحلیل شاخص‌ها و استخراج کارنامه مشاور",
      icon: BarChart3Icon,
      colorClass: "text-purple-600 dark:text-purple-400",
      steps: [
        "شناسایی نام مشاور و بازه زمانی ارزیابی…",
        "استعلام داده‌های KPI و آمار معاملات ثبت‌شده…",
        "محاسبه نرخ تبدیل و شاخص‌های بازدهی…",
        "تدوین و آماده‌سازی کارنامه تحلیلی مشاور…",
      ],
    };
  }

  // 2. Activities & Follow-ups
  if (
    testRoot("پیگیری", "فعالیت", "تماس", "جلسه", "یادآوری", "وظیفه", "تسک", "task", "followup") ||
    norm.includes("کارتابل")
  ) {
    return {
      type: "activities",
      headerTitle: "بررسی پیگیری‌ها و فعالیت‌های ثبت‌شده",
      icon: CalendarClockIcon,
      colorClass: "text-indigo-600 dark:text-indigo-400",
      steps: [
        "بررسی کارتابل کاری، تماس‌ها و جلسات…",
        "واکشی سوابق پیگیری و اقدامات انجام‌شده…",
        "دسته‌بندی موارد معوق و قرارهای امروز…",
      ],
    };
  }

  // 3. Leads & Customers
  if (testRoot("لید", "سرنخ", "متقاضی", "مشتری", "مخاطب", "خریدار", "مستاجر")) {
    return {
      type: "leads",
      headerTitle: "جستجوی پرونده متقاضیان و سرنخ‌ها",
      icon: UsersIcon,
      colorClass: "text-amber-600 dark:text-amber-400",
      steps: [
        "بررسی فیلترهای قصد متقاضی و مرحله قیف فروش…",
        "جستجو در بانک سرنخ‌ها و مخاطبان فعال…",
        "اولویت‌بندی متقاضیان جهت پیگیری و پیشنهاد…",
      ],
    };
  }

  // 4. Deals & Contracts
  if (
    testRoot("قرارداد", "معامله", "مبایعه", "اجاره نامه", "کمیسیون", "قولنامه", "حق التحریر", "سند") ||
    norm.includes("مبایعه‌نامه") ||
    norm.includes("اجاره‌نامه")
  ) {
    return {
      type: "deals",
      headerTitle: "واکشی پرونده معاملات و قراردادها",
      icon: HandshakeIcon,
      colorClass: "text-emerald-600 dark:text-emerald-400",
      steps: [
        "جستجوی پرونده قراردادها و اسناد ثبت‌شده…",
        "محاسبه مبالغ کمیسیون و وضعیت‌های حقوقی…",
        "آماده‌سازی گزارش جامع معاملات…",
      ],
    };
  }

  // 5. Properties & Files
  if (
    testRoot(
      "ملک",
      "املاک",
      "آپارتمان",
      "ویلا",
      "ویلایی",
      "زمین",
      "مغازه",
      "خانه",
      "خونه",
      "سوئیت",
      "پنت هاوس",
      "رهن",
      "اجاره",
      "ودیعه",
      "خواب",
      "متراژ",
      "پیش فروش"
    ) ||
    testRoot("کارشناسان", "شهرک کارشناسان", "عالی قاپو", "شهرک آزادی", "الهیه", "حافظ", "سعدی", "نیاوران", "سعادت آباد", "شریعتی") ||
    norm.includes("عالی‌قاپو") ||
    norm.includes("پیش‌فروش") ||
    norm.includes("پنت‌هاوس")
  ) {
    return {
      type: "properties",
      headerTitle: "جستجو و تطبیق فایل‌های املاک",
      icon: Building2Icon,
      colorClass: "text-sky-600 dark:text-sky-400",
      steps: [
        "خواندن معیارهای درخواستی، متراژ و منطقه…",
        "فراخوانی ابزار جستجوی املاک در دیتابیس…",
        "تطبیق فایل‌های فعال و مقایسه امکانات…",
        "تنظیم مشخصات و آماده‌سازی فایل‌های برتر…",
      ],
    };
  }

  // Fallback: General AI Processing
  return {
    type: "general",
    headerTitle: "تحلیل درخواست و پردازش هوشمند",
    icon: SparklesIcon,
    colorClass: "text-primary",
    steps: [
      "تحلیل متن و درک زمینه گفتگو…",
      "پردازش پرسش در پایگاه دانش دستیار…",
      "تنظیم و نگارش پاسخ بهینه…",
    ],
  };
}

export function LiveExecutionPipeline({ prompt }: { prompt: string }) {
  const pipeline = React.useMemo(() => getPipelineForPrompt(prompt), [prompt]);
  const [activeStep, setActiveStep] = React.useState(0);
  const [elapsed, setElapsed] = React.useState(1);

  React.useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const diffSec = Math.max(1, Math.floor((now - start) / 1000));
      setElapsed(diffSec);

      // Advance steps smoothly every ~850ms
      const stepIdx = Math.min(
        pipeline.steps.length - 1,
        Math.floor((now - start) / 850)
      );
      setActiveStep(stepIdx);
    }, 200);

    return () => clearInterval(timer);
  }, [pipeline.steps.length]);

  const HeaderIcon = pipeline.icon;

  return (
    <div className="flex justify-end">
      <div className="w-fit max-w-[95%] sm:max-w-[85%] rounded-2xl border border-border/60 bg-muted/70 px-4 py-3 shadow-xs transition-all duration-300">
        {/* Header with Icon, Category Title & Elapsed Counter */}
        <div className="mb-2.5 flex items-center justify-between gap-6 border-b border-border/40 pb-2">
          <div className="flex items-center gap-2">
            <HeaderIcon className={cn("size-4 animate-pulse shrink-0", pipeline.colorClass)} />
            <span className="text-xs font-semibold text-foreground whitespace-nowrap">
              {pipeline.headerTitle}
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground tabular-nums shrink-0 whitespace-nowrap">
            {elapsed} ثانیه
          </span>
        </div>

        {/* Pipeline Steps via Trace */}
        <Trace className="w-full space-y-1.5">
          {pipeline.steps.map((stepText, idx) => {
            const isDone = idx < activeStep;
            const isRunning = idx === activeStep;
            const isPending = idx > activeStep;

            return (
              <TraceLine
                key={idx}
                status={isRunning ? "running" : isPending ? "pending" : undefined}
                className={cn(
                  "text-xs transition-colors duration-200",
                  isDone && "text-muted-foreground",
                  isRunning && "text-foreground font-medium",
                  isPending && "text-muted-foreground/40"
                )}
              >
                <TraceIcon>
                  {isDone ? (
                    <CircleCheckIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : isRunning ? (
                    <LoaderCircleIcon className="size-3.5 animate-spin text-primary" />
                  ) : (
                    <span className="size-1.5 rounded-full bg-muted-foreground/30" />
                  )}
                </TraceIcon>
                <TraceTitle className="text-xs">
                  {stepText}
                </TraceTitle>
              </TraceLine>
            );
          })}
        </Trace>
      </div>
    </div>
  );
}
