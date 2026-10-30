"use client";

import * as React from "react";
import {
  BarChart3Icon,
  Building2Icon,
  CalendarClockIcon,
  CheckCircle2Icon,
  ContactIcon,
  HandshakeIcon,
  HomeIcon,
  UserCheckIcon,
  UserCogIcon,
  UsersIcon,
  WrenchIcon,
} from "lucide-react";

import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";
import { cn } from "@/lib/utils";
import type { AssistantCitation, AssistantToolCall } from "@/services/assistant-service";

export interface ParsedToolInfo {
  title: string;
  subTitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  tags: { label: string; value: string }[];
  colorClass: string;
}

export function getEffectiveToolCalls(
  toolCalls?: AssistantToolCall[],
  citations?: AssistantCitation[]
): AssistantToolCall[] {
  if (toolCalls && toolCalls.length > 0) {
    return toolCalls;
  }
  if (!citations || citations.length === 0) {
    return [];
  }
  const calls: AssistantToolCall[] = [];
  const entityTypes = new Set(citations.map((c) => c.entityType));

  if (entityTypes.has("property")) {
    const props = citations.filter((c) => c.entityType === "property");
    calls.push({
      id: "syn-prop",
      name: "search_properties",
      arguments: JSON.stringify({
        count: `${props.length} فایل ملک`,
      }),
    });
  }
  if (entityTypes.has("lead")) {
    const leads = citations.filter((c) => c.entityType === "lead");
    calls.push({
      id: "syn-lead",
      name: "search_leads",
      arguments: JSON.stringify({
        count: `${leads.length} متقاضی`,
      }),
    });
  }
  if (entityTypes.has("deal")) {
    const deals = citations.filter((c) => c.entityType === "deal");
    calls.push({
      id: "syn-deal",
      name: "search_deals",
      arguments: JSON.stringify({
        count: `${deals.length} معامله`,
      }),
    });
  }
  return calls;
}

export function parseToolCall(call: AssistantToolCall): ParsedToolInfo {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let args: Record<string, any> = {};
  try {
    args =
      typeof call.arguments === "string"
        ? JSON.parse(call.arguments)
        : call.arguments || {};
  } catch {
    args = {};
  }

  switch (call.name) {
    case "search_properties": {
      const tags: { label: string; value: string }[] = [];
      if (args.district) tags.push({ label: "محله", value: String(args.district) });
      if (args.dealType) {
        const dealNames: Record<string, string> = {
          SALE: "فروش",
          RENT: "رهن و اجاره",
          PRE_SALE: "پیش‌فروش",
          PARTICIPATION: "مشارکت",
        };
        tags.push({ label: "نوع معامله", value: dealNames[args.dealType] || args.dealType });
      }
      if (args.propertyType) {
        const propNames: Record<string, string> = {
          APARTMENT: "آپارتمان",
          VILLA: "ویلا",
          HOUSE: "ویلایی/خانه",
          LAND: "زمین",
          OFFICE: "اداری",
          COMMERCIAL: "تجاری",
        };
        tags.push({ label: "نوع ملک", value: propNames[args.propertyType] || args.propertyType });
      }
      if (args.rooms) tags.push({ label: "تعداد خواب", value: `${args.rooms} خواب` });
      if (args.minArea || args.maxArea) {
        tags.push({
          label: "متراژ",
          value: `${args.minArea || 0} تا ${args.maxArea || "…"} متر`,
        });
      }
      if (args.minPrice || args.maxPrice) {
        tags.push({ label: "بودجه خرید", value: "فیلتر اعمال شد" });
      }
      if (args.minMortgage || args.maxMortgage || args.minRent || args.maxRent) {
        tags.push({ label: "ودیعه/اجاره", value: "فیلتر اعمال شد" });
      }
      if (args.count) tags.push({ label: "نتیجه", value: String(args.count) });
      if (args.search) tags.push({ label: "عبارت", value: String(args.search) });

      const subTitle = args.district ? `در محله «${args.district}»` : "با فیلترهای مشخص‌شده";
      return {
        title: "جستجوی فایل‌های املاک",
        subTitle,
        icon: Building2Icon,
        tags,
        colorClass: "text-sky-600 dark:text-sky-400",
      };
    }

    case "get_property": {
      return {
        title: "واکشی مشخصات ملک",
        subTitle: args.id ? `کد فایل: ${args.id}` : undefined,
        icon: HomeIcon,
        tags: args.id ? [{ label: "شناسه ملک", value: String(args.id) }] : [],
        colorClass: "text-blue-600 dark:text-blue-400",
      };
    }

    case "search_leads": {
      const tags: { label: string; value: string }[] = [];
      if (args.count) tags.push({ label: "نتیجه", value: String(args.count) });
      if (args.search) tags.push({ label: "جستجو", value: String(args.search) });
      if (args.stage) {
        const stageNames: Record<string, string> = {
          NEW: "جدید",
          CONTACTED: "تماس گرفته‌شده",
          INTERESTED: "راغب",
          NEGOTIATION: "در حال مذاکره",
          CLOSED: "بسته‌شده",
          LOST: "از دست رفته",
        };
        tags.push({ label: "مرحله", value: stageNames[args.stage] || args.stage });
      }
      if (args.intent) {
        tags.push({ label: "قصد", value: args.intent === "BUY" ? "خرید" : "اجاره" });
      }

      return {
        title: "جستجوی متقاضیان و سرنخ‌ها (Leads)",
        subTitle: args.search ? `«${args.search}»` : undefined,
        icon: UsersIcon,
        tags,
        colorClass: "text-amber-600 dark:text-amber-400",
      };
    }

    case "get_lead": {
      return {
        title: "دریافت پرونده متقاضی",
        subTitle: args.id ? `شناسه: ${args.id}` : undefined,
        icon: UserCheckIcon,
        tags: args.id ? [{ label: "شناسه لید", value: String(args.id) }] : [],
        colorClass: "text-amber-600 dark:text-amber-400",
      };
    }

    case "search_deals": {
      const tags: { label: string; value: string }[] = [];
      if (args.search) tags.push({ label: "متن", value: String(args.search) });
      if (args.status) tags.push({ label: "وضعیت", value: String(args.status) });
      if (args.type) tags.push({ label: "نوع معامله", value: String(args.type) });

      return {
        title: "بررسی پرونده‌های معاملات و قراردادها",
        subTitle: args.search ? `«${args.search}»` : undefined,
        icon: HandshakeIcon,
        tags,
        colorClass: "text-emerald-600 dark:text-emerald-400",
      };
    }

    case "get_deal": {
      return {
        title: "واکشی اطلاعات معامله",
        subTitle: args.id ? `شناسه: ${args.id}` : undefined,
        icon: HandshakeIcon,
        tags: args.id ? [{ label: "شناسه معامله", value: String(args.id) }] : [],
        colorClass: "text-emerald-600 dark:text-emerald-400",
      };
    }

    case "search_activities": {
      const tags: { label: string; value: string }[] = [];
      if (args.count) tags.push({ label: "نتیجه", value: String(args.count) });
      if (args.search) tags.push({ label: "جستجو", value: String(args.search) });
      if (args.type) tags.push({ label: "نوع فعالیت", value: String(args.type) });
      if (args.status) tags.push({ label: "وضعیت", value: String(args.status) });

      return {
        title: "بررسی پیگیری‌ها و فعالیت‌ها",
        subTitle: args.type ? `نوع: ${args.type}` : undefined,
        icon: CalendarClockIcon,
        tags,
        colorClass: "text-indigo-600 dark:text-indigo-400",
      };
    }

    case "search_customers":
    case "get_customer": {
      const tags: { label: string; value: string }[] = [];
      if (args.search) tags.push({ label: "نام یا تماس", value: String(args.search) });
      if (args.id) tags.push({ label: "شناسه", value: String(args.id) });

      return {
        title: call.name === "get_customer" ? "واکشی پروفایل مشتری" : "جستجوی پرونده مشتریان",
        subTitle: args.search ? `«${args.search}»` : undefined,
        icon: ContactIcon,
        tags,
        colorClass: "text-teal-600 dark:text-teal-400",
      };
    }

    case "get_staff_performance": {
      const tags: { label: string; value: string }[] = [];
      if (args.consultantName) tags.push({ label: "مشاور", value: String(args.consultantName) });
      if (args.preset) {
        const presets: Record<string, string> = {
          current_month: "ماه جاری",
          last_7_days: "۷ روز گذشته",
          last_30_days: "۳۰ روز گذشته",
          last_90_days: "۳ ماه گذشته",
        };
        tags.push({ label: "بازه زمانی", value: presets[args.preset] || args.preset });
      }

      return {
        title: "استخراج کارنامه و شاخص‌های KPI",
        subTitle: args.consultantName ? `برای مشاور «${args.consultantName}»` : "گزارش کلی آژانس",
        icon: BarChart3Icon,
        tags,
        colorClass: "text-purple-600 dark:text-purple-400",
      };
    }

    case "search_staff": {
      return {
        title: "جستجوی پرسنل و مشاوران",
        subTitle: args.search ? `نام: «${args.search}»` : undefined,
        icon: UserCogIcon,
        tags: args.search ? [{ label: "عبارت", value: String(args.search) }] : [],
        colorClass: "text-violet-600 dark:text-violet-400",
      };
    }

    default: {
      return {
        title: `اجرای ابزار ${call.name}`,
        icon: WrenchIcon,
        tags: Object.entries(args).map(([k, v]) => ({ label: k, value: String(v) })),
        colorClass: "text-muted-foreground",
      };
    }
  }
}

export function ToolCallItem({ call }: { call: AssistantToolCall }) {
  const [open, setOpen] = React.useState(false);
  const info = parseToolCall(call);
  const Icon = info.icon;

  if (info.tags.length === 0) {
    return (
      <div className="rounded-lg bg-background/50 px-2.5 py-1.5 border border-border/40">
        <TraceLine>
          <TraceIcon>
            <Icon className={cn("size-3.5", info.colorClass)} />
          </TraceIcon>
          <TraceTitle className="text-xs font-medium text-foreground">
            {info.title}
          </TraceTitle>
          {info.subTitle && (
            <TraceDescription className="text-[11px] text-muted-foreground">
              {info.subTitle}
            </TraceDescription>
          )}
        </TraceLine>
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-background/50 border border-border/40 px-2.5 py-1.5">
      <TraceCollapsible open={open} onOpenChange={setOpen}>
        <TraceCollapsibleTrigger className="w-full justify-between p-0.5 text-xs">
          <TraceLine>
            <TraceIcon>
              <Icon className={cn("size-3.5", info.colorClass)} />
            </TraceIcon>
            <TraceTitle className="text-xs font-medium text-foreground">
              {info.title}
            </TraceTitle>
            {info.subTitle && (
              <TraceDescription className="text-[11px] text-muted-foreground hidden sm:inline">
                {info.subTitle}
              </TraceDescription>
            )}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="mt-1.5 pt-1.5 border-t border-border/40 ms-0 ps-0">
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {info.tags.map((tag, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 rounded bg-muted/60 px-2 py-0.5 border border-border/50 text-foreground"
              >
                <span className="text-muted-foreground">{tag.label}:</span>
                <span className="font-medium">{tag.value}</span>
              </span>
            ))}
          </div>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </div>
  );
}

export function ToolCallsTrace({ calls }: { calls: AssistantToolCall[] }) {
  const [openAll, setOpenAll] = React.useState(false);
  if (!calls || calls.length === 0) return null;

  return (
    <div className="mb-2.5 rounded-xl border border-border/50 bg-muted/30 p-2 w-full min-w-0 max-w-full overflow-hidden">
      <Trace>
        <TraceCollapsible open={openAll} onOpenChange={setOpenAll}>
          <TraceCollapsibleTrigger className="p-1 -mx-1 text-xs font-medium text-muted-foreground hover:text-foreground">
            <TraceLine>
              <TraceIcon>
                <CheckCircle2Icon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              </TraceIcon>
              <TraceTitle className="text-xs font-medium">
                {calls.length === 1
                  ? "۱ مرحله ابزار اجرا شد"
                  : `${calls.length} مرحله ابزار فراخوانی شد`}
              </TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent className="mt-2 space-y-1.5 pt-1 border-t border-border/40 ms-0 ps-0">
            {calls.map((call, idx) => (
              <ToolCallItem key={call.id || `${call.name}-${idx}`} call={call} />
            ))}
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
    </div>
  );
}
