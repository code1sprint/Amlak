"use client";

/**
 * AMLAK CRM — Article Visual Mockups
 * -----------------------------------
 * Highly realistic and interactive visual representations of CRM panel
 * screens, forms, tables, and workflows to serve as educational images
 * in the support documentation articles.
 */

import * as React from "react";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  BellRingIcon,
  Building2Icon,
  CalculatorIcon,
  CalendarDaysIcon,
  CalendarIcon,
  CheckCircle2Icon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CoinsIcon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  FileSpreadsheetIcon,
  HandshakeIcon,
  HomeIcon,
  KanbanIcon,
  LockIcon,
  MapPinIcon,
  MessageSquareIcon,
  PencilIcon,
  PhoneCallIcon,
  PrinterIcon,
  SearchIcon,
  SendIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SlidersIcon,
  SparklesIcon,
  Trash2Icon,
  TrendingUpIcon,
  UserCheckIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface MockupProps {
  type?: string;
  caption?: string;
}

export function ArticleMockup({ type, caption }: MockupProps) {
  return (
    <div className="my-4 overflow-hidden rounded-xl border border-border/80 bg-gradient-to-b from-muted/30 to-muted/80 shadow-md sm:my-5 sm:rounded-2xl">
      {/* Window Header */}
      <div className="flex items-center justify-between border-b border-border/60 bg-card/60 px-3 py-2 backdrop-blur-sm sm:px-4 sm:py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-rose-500/80 sm:size-2.5" />
          <span className="size-2 rounded-full bg-amber-500/80 sm:size-2.5" />
          <span className="size-2 rounded-full bg-emerald-500/80 sm:size-2.5" />
          <span className="mr-1.5 text-[11px] font-mono text-muted-foreground sm:mr-2 sm:text-xs">
            پیش‌نمایش زنده پنل املاک
          </span>
        </div>
        <Badge variant="outline" className="text-[10px] font-normal tracking-wide sm:text-[11px]">
          نمای تعاملی آموزش
        </Badge>
      </div>

      {/* Mockup Canvas */}
      <div className="overflow-x-auto p-2.5 sm:p-5 md:p-6">
        {type === "customer-overview" && <CustomerOverviewMockup />}
        {type === "customer-form" && <CustomerFormMockup />}
        {type === "customer-roles" && <CustomerRolesMockup />}
        {type === "quick-lead" && <QuickLeadMockup />}
        {type === "customer-privacy" && <CustomerPrivacyMockup />}
        {type === "customers-table" && <CustomersTableMockup />}
        {type === "customer-tabs" && <CustomerTabsMockup />}
        {type === "customer-workflow" && <CustomerWorkflowMockup />}
        {type === "property-sale-matrix" && <PropertySaleMatrixMockup />}
        {type === "property-pricing-calculator" && <PropertyPricingCalculatorMockup />}
        {type === "property-rent-form" && <PropertyRentFormMockup />}
        {type === "property-presale-timeline" && <PropertyPresaleTimelineMockup />}
        {type === "property-participation-stepper" && <PropertyParticipationStepperMockup />}
        {type === "property-divar-generator" && <PropertyDivarGeneratorMockup />}
        {type === "property-sheet-mockup" && <PropertySheetMockup />}
        {type === "lead-concept-diagram" && <LeadConceptDiagramMockup />}
        {type === "lead-form-mockup" && <LeadFormMockup />}
        {type === "lead-pipeline-funnel" && <LeadPipelineFunnelMockup />}
        {type === "lead-smart-match-mockup" && <LeadSmartMatchMockup />}
        {type === "lead-activity-scheduler" && <LeadActivitySchedulerMockup />}
        {type === "lead-conversion-deal" && <LeadConversionDealMockup />}
        {type === "lead-consultant-mindmap" && <LeadConsultantMindmapMockup />}
        {type === "activity-hub-flow" && <ActivityHubFlowMockup />}
        {type === "activity-workbench-mockup" && <ActivityWorkbenchMockup />}
        {type === "activity-form-mockup" && <ActivityFormMockup />}
        {type === "activity-dual-party-mockup" && <ActivityDualPartyMockup />}
        {type === "activity-complete-mockup" && <ActivityCompleteMockup />}
        {type === "activity-sms-flow-mockup" && <ActivitySmsFlowMockup />}
        {type === "activity-sa-conflict-mockup" && <ActivitySaConflictMockup />}
        {type === "activity-lead-deal-mockup" && <ActivityLeadDealMockup />}
      </div>

      {/* Caption footer */}
      {caption && (
        <div className="border-t border-border/40 bg-card/40 px-4 py-2 text-center text-xs text-muted-foreground">
          {caption}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Customer Overview Diagram                                                */
/* -------------------------------------------------------------------------- */
function CustomerOverviewMockup() {
  return (
    <div className="flex flex-col items-center justify-center gap-6 py-2">
      {/* Central Identity Hub */}
      <div className="relative z-10 w-full max-w-md rounded-2xl border-2 border-primary/40 bg-card p-5 text-center shadow-lg ring-4 ring-primary/10">
        <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
          <UserIcon className="size-7" />
        </div>
        <div className="flex items-center justify-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">شناسه یکتای مشتری</span>
          <Badge className="bg-primary/15 text-primary hover:bg-primary/20">هسته مرکزی</Badge>
        </div>
        <h4 className="mt-1 text-lg font-bold">مهندس علیرضا کیانی</h4>
        <p className="mt-0.5 text-xs text-muted-foreground" dir="ltr">
          0912 345 6789 · alireza.kiani@gmail.com
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          <Badge variant="secondary" className="text-xs">خریدار</Badge>
          <Badge variant="secondary" className="text-xs">فروشنده</Badge>
          <Badge variant="secondary" className="text-xs">سرمایه‌گذار</Badge>
        </div>
      </div>

      {/* Connected Branches */}
      <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
        {/* Left: Demands / Leads */}
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4 text-right">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400">
              <KanbanIcon className="size-4" /> تقاضاها در قیف (Leads)
            </span>
            <Badge variant="outline" className="border-blue-500/30 text-xs">۲ مورد فعال</Badge>
          </div>
          <div className="mt-3 space-y-2">
            <div className="rounded-lg bg-card/80 p-2.5 text-xs shadow-sm ring-1 ring-border/50">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">خرید آپارتمان مسکونی</span>
                <Badge variant="secondary" className="text-[10px]">مذاکره</Badge>
              </div>
              <p className="mt-1 text-muted-foreground">بودجه: ۱۵ میلیارد تومان · نیاوران / فرمانیه</p>
            </div>
            <div className="rounded-lg bg-card/80 p-2.5 text-xs shadow-sm ring-1 ring-border/50">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">خرید زمین تجاری</span>
                <Badge variant="secondary" className="text-[10px]">علاقه‌مند</Badge>
              </div>
              <p className="mt-1 text-muted-foreground">بودجه: ۲۵ میلیارد تومان · سعادت‌آباد</p>
            </div>
          </div>
        </div>

        {/* Right: Properties / Supply */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-right">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
              <Building2Icon className="size-4" /> املاک تحت مالکیت (Properties)
            </span>
            <Badge variant="outline" className="border-emerald-500/30 text-xs">۱ ملک سپرده‌شده</Badge>
          </div>
          <div className="mt-3 space-y-2">
            <div className="rounded-lg bg-card/80 p-2.5 text-xs shadow-sm ring-1 ring-border/50">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">آپارتمان ۱۶۵ متری ۳ خواب</span>
                <Badge className="bg-emerald-500/15 text-[10px] text-emerald-600 dark:text-emerald-400">
                  موجود برای فروش
                </Badge>
              </div>
              <p className="mt-1 text-muted-foreground">قیمت: ۱۸٫۵ میلیارد تومان · ولنجک</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Customer Form Mockup                                                     */
/* -------------------------------------------------------------------------- */
function CustomerFormMockup() {
  return (
    <Card className="mx-auto max-w-xl border-border bg-card p-5 shadow-sm">
      <div className="mb-4 border-b pb-3">
        <h4 className="font-semibold text-foreground">افزودن مشتری جدید</h4>
        <p className="text-xs text-muted-foreground">اطلاعات هویتی و ارتباطی مشتری را با دقت وارد کنید.</p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 text-right">
        <div>
          <label className="text-xs font-medium text-foreground">
            نام و نام خانوادگی <span className="text-destructive">*</span>
          </label>
          <div className="mt-1 flex h-9 items-center rounded-md border border-primary bg-primary/5 px-3 text-xs font-semibold">
            دکتر حمیدرضا فرهمند
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-foreground">
            شماره موبایل <span className="text-destructive">*</span>
          </label>
          <div className="mt-1 flex h-9 items-center rounded-md border border-primary bg-primary/5 px-3 font-mono text-xs font-semibold" dir="ltr">
            0912 111 2233
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground">تلفن ثابت</label>
          <div className="mt-1 flex h-9 items-center rounded-md border border-border px-3 font-mono text-xs text-foreground" dir="ltr">
            021 2266 7788
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground">کد ملی</label>
          <div className="mt-1 flex h-9 items-center rounded-md border border-border px-3 font-mono text-xs text-foreground" dir="ltr">
            0078901234
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs font-medium text-foreground">
            مشاور مسئول پرونده <span className="text-destructive">*</span>
          </label>
          <div className="mt-1 flex h-9 items-center justify-between rounded-md border border-border px-3 text-xs">
            <span className="flex items-center gap-2">
              <UserCheckIcon className="size-3.5 text-primary" />
              امیرحسین رضایی (مشاور ارشد فروش)
            </span>
            <Badge variant="secondary" className="text-[10px]">قفل روی شما</Badge>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs font-medium text-foreground">
            نقش‌های مشتری <span className="text-destructive">*</span>
          </label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <span className="rounded-md border border-primary bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
              ✓ خریدار
            </span>
            <span className="rounded-md border border-primary bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
              ✓ فروشنده
            </span>
            <span className="rounded-md border border-border bg-background px-3 py-1 text-xs font-normal text-muted-foreground hover:bg-muted">
              مستأجر
            </span>
            <span className="rounded-md border border-border bg-background px-3 py-1 text-xs font-normal text-muted-foreground hover:bg-muted">
              موجر
            </span>
            <span className="rounded-md border border-primary bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
              ✓ سرمایه‌گذار
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Customer Roles Selector Mockup                                          */
/* -------------------------------------------------------------------------- */
function CustomerRolesMockup() {
  const roles = [
    { title: "خریدار (Buyer)", desc: "متقاضی خرید واحد مسکونی، تجاری، ویلا یا زمین با سرمایه نقد/وام", active: true, color: "border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400" },
    { title: "فروشنده (Seller)", desc: "مالک فایل ملکی که قصد نقد کردن یا تبدیل به احسن ملک خود را دارد", active: true, color: "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
    { title: "مستأجر (Tenant)", desc: "متقاضی رهن و اجاره واحد آماده برای سکونت یا استفاده اداری/تجاری", active: false, color: "border-border text-muted-foreground" },
    { title: "موجر (Landlord)", desc: "صاحب‌خانه متقاضی واگذاری ملک مسکونی یا تجاری با ودیعه و اجاره‌بها", active: false, color: "border-border text-muted-foreground" },
    { title: "سرمایه‌گذار (Investor)", desc: "دیدگاه سودآوری، خرید پکیجی، پروژه‌های پیش‌فروش یا خریدهای زیر قیمت", active: true, color: "border-purple-500 bg-purple-500/10 text-purple-600 dark:text-purple-400" },
    { title: "مشارکت در ساخت (Partner)", desc: "سازندگان دارای رزومه یا مالکان کلنگی متقاضی انعقاد قرارداد مشارکت", active: false, color: "border-border text-muted-foreground" },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {roles.map((r, i) => (
        <div
          key={i}
          className={cn(
            "rounded-xl border p-3.5 text-right transition-all",
            r.color
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">{r.title}</span>
            {r.active ? (
              <Badge className="bg-primary/20 text-[10px] text-primary">فعال در پرونده</Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] text-muted-foreground">غیرفعال</Badge>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{r.desc}</p>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Quick Lead Mockup                                                       */
/* -------------------------------------------------------------------------- */
function QuickLeadMockup() {
  return (
    <Card className="mx-auto max-w-xl border-dashed border-primary/50 bg-primary/[0.02] p-4 text-right">
      <div className="flex items-center justify-between border-b border-primary/20 pb-2.5">
        <label className="flex items-center gap-2 text-sm font-semibold text-primary">
          <CheckCircle2Icon className="size-4 text-primary" />
          ثبت لید اولیه در قیف فروش (خرید / اجاره)
        </label>
        <Badge variant="outline" className="text-xs font-normal">صرفه‌جویی در زمان مشاور</Badge>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <span className="text-xs font-medium text-foreground">نوع قصد متقاضی</span>
          <div className="mt-1 flex h-9 items-center justify-between rounded-md border border-border bg-card px-3 text-xs">
            <span>خرید قطعی (Buy)</span>
            <Badge variant="secondary" className="text-[10px]">نقدی</Badge>
          </div>
        </div>

        <div>
          <span className="text-xs font-medium text-foreground">نوع ملک درخواستی</span>
          <div className="mt-1 flex h-9 items-center justify-between rounded-md border border-border bg-card px-3 text-xs">
            <span>آپارتمان مسکونی</span>
            <Building2Icon className="size-3.5 text-muted-foreground" />
          </div>
        </div>

        <div className="sm:col-span-2">
          <span className="text-xs font-medium text-foreground">سقف بودجه خریدار</span>
          <div className="mt-1 flex h-10 items-center justify-between rounded-md border border-primary/60 bg-primary/5 px-3">
            <span className="font-mono text-sm font-bold text-primary">۱۲,۵۰۰,۰۰۰,۰۰۰</span>
            <span className="text-xs font-medium text-primary">تومان (دوازده و نیم میلیارد)</span>
          </div>
        </div>

        <div className="sm:col-span-2">
          <span className="text-xs font-medium text-foreground">محله‌های اولویت‌دار خریدار</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge variant="secondary" className="gap-1 text-xs">فرمانیه ✕</Badge>
            <Badge variant="secondary" className="gap-1 text-xs">نیاوران ✕</Badge>
            <Badge variant="secondary" className="gap-1 text-xs">اقدسیه ✕</Badge>
            <span className="flex items-center rounded-md border border-dashed px-2.5 py-0.5 text-xs text-muted-foreground">
              + افزودن محله
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Customer Privacy Comparison                                             */
/* -------------------------------------------------------------------------- */
function CustomerPrivacyMockup() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Consultant Owner View */}
      <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-4 text-right">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <ShieldCheckIcon className="size-4" /> نمای شما (مشاور مسئول)
          </span>
          <Badge className="bg-emerald-500/20 text-[10px] text-emerald-600 dark:text-emerald-400">دسترسی کامل</Badge>
        </div>
        <div className="mt-3 space-y-2 text-xs">
          <div className="flex justify-between rounded bg-card p-2 ring-1 ring-border/50">
            <span className="text-muted-foreground">شماره موبایل:</span>
            <span className="font-mono font-bold text-foreground">0912 345 6789</span>
          </div>
          <div className="flex justify-between rounded bg-card p-2 ring-1 ring-border/50">
            <span className="text-muted-foreground">تلفن ثابت:</span>
            <span className="font-mono font-medium text-foreground">021 2288 9900</span>
          </div>
          <div className="flex justify-between rounded bg-card p-2 ring-1 ring-border/50">
            <span className="text-muted-foreground">کد ملی:</span>
            <span className="font-mono font-medium text-foreground">0065432109</span>
          </div>
          <div className="flex justify-between rounded bg-card p-2 ring-1 ring-border/50">
            <span className="text-muted-foreground">یادداشت شخصی:</span>
            <span className="font-medium text-foreground">مشتری نقدی و بسیار خوش‌قول، فقط عصرها</span>
          </div>
        </div>
      </div>

      {/* Restricted View for Other Agents */}
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-right">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
            <ShieldAlertIcon className="size-4" /> نمای سایر همکاران آژانس
          </span>
          <Badge className="bg-amber-500/20 text-[10px] text-amber-700 dark:text-amber-400">مخاطب محفوظ</Badge>
        </div>
        <div className="mt-3 space-y-2 text-xs">
          <div className="flex justify-between rounded bg-card p-2 ring-1 ring-border/50">
            <span className="text-muted-foreground">شماره موبایل:</span>
            <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
              <LockIcon className="size-3" /> محفوظ
            </span>
          </div>
          <div className="flex justify-between rounded bg-card p-2 ring-1 ring-border/50">
            <span className="text-muted-foreground">تلفن ثابت:</span>
            <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
              <LockIcon className="size-3" /> محفوظ
            </span>
          </div>
          <div className="flex justify-between rounded bg-card p-2 ring-1 ring-border/50">
            <span className="text-muted-foreground">کد ملی:</span>
            <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
              <LockIcon className="size-3" /> محفوظ
            </span>
          </div>
          <div className="rounded bg-amber-500/10 p-2 text-center text-[11px] font-medium text-amber-800 dark:text-amber-300">
            «برای هرگونه هماهنگی بازدید با این مشتری با آقای رضایی تماس بگیرید.»
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Customers Table Mockup                                                  */
/* -------------------------------------------------------------------------- */
function CustomersTableMockup() {
  const rows = [
    { name: "مهندس علیرضا کیانی", mobile: "0912 345 6789", roles: ["خریدار", "سرمایه‌گذار"], consultant: "امیرحسین رضایی", tag: "نقد", date: "۱۴۰۴/۰۶/۲۰" },
    { name: "دکتر سارا شمس", mobile: "0912 888 4411", roles: ["فروشنده"], consultant: "مریم احمدی", tag: "فوری", date: "۱۴۰۴/۰۶/۲۲" },
    { name: "حاج محمود تهرانی", mobile: "0935 222 9900", roles: ["موجر", "شریک ساخت"], consultant: "شما", tag: "سازنده", date: "۱۴۰۴/۰۶/۲۴" },
  ];

  return (
    <div className="rounded-xl border bg-card text-right shadow-sm">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-xs">
            <SearchIcon className="absolute right-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <div className="h-8 rounded-md border border-border bg-background pr-8 pl-3 pt-1.5 text-xs text-muted-foreground">
              جستجو با نام، موبایل یا کد ملی…
            </div>
          </div>
          <Badge variant="outline" className="h-8 gap-1 text-xs">
            نقش: همه نقش‌ها
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm">
            + افزودن مشتری
          </span>
        </div>
      </div>

      {/* Mini Table */}
      <div className="overflow-x-auto text-xs">
        <table className="w-full">
          <thead className="border-b bg-muted/40 text-muted-foreground">
            <tr>
              <th className="p-2.5 font-medium text-right">نام مشتری</th>
              <th className="p-2.5 font-medium text-right">موبایل</th>
              <th className="p-2.5 font-medium text-right">نقش‌ها</th>
              <th className="p-2.5 font-medium text-right">مشاور</th>
              <th className="p-2.5 font-medium text-right">برچسب</th>
              <th className="p-2.5 font-medium text-center">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((r, i) => (
              <tr key={i} className="hover:bg-muted/30">
                <td className="p-2.5 font-semibold text-foreground">{r.name}</td>
                <td className="p-2.5 font-mono text-muted-foreground" dir="ltr">{r.mobile}</td>
                <td className="p-2.5">
                  <div className="flex gap-1">
                    {r.roles.map((role) => (
                      <Badge key={role} variant="outline" className="text-[10px]">{role}</Badge>
                    ))}
                  </div>
                </td>
                <td className="p-2.5 text-muted-foreground">{r.consultant}</td>
                <td className="p-2.5">
                  <Badge variant="secondary" className="text-[10px]">{r.tag}</Badge>
                </td>
                <td className="p-2.5 text-center">
                  <div className="flex justify-center gap-1.5">
                    <span className="rounded p-1 text-muted-foreground hover:bg-muted"><EyeIcon className="size-3.5" /></span>
                    <span className="rounded p-1 text-muted-foreground hover:bg-muted"><PencilIcon className="size-3.5" /></span>
                    <span className="rounded p-1 text-destructive hover:bg-destructive/10"><Trash2Icon className="size-3.5" /></span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Customer Tabs Profile Mockup                                            */
/* -------------------------------------------------------------------------- */
function CustomerTabsMockup() {
  return (
    <div className="rounded-xl border bg-card p-4 text-right shadow-sm">
      {/* Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-base font-bold text-primary">
            ع‌ک
          </div>
          <div>
            <h4 className="text-sm font-bold text-foreground">مهندس علیرضا کیانی</h4>
            <p className="text-xs text-muted-foreground">خریدار · فروشنده · سرمایه‌گذار</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground">
            ویرایش
          </span>
          <span className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm">
            ایجاد معامله (Deal)
          </span>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="mt-3 flex flex-wrap gap-1.5 border-b pb-2">
        <span className="rounded-md bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
          اطلاعات کلی
        </span>
        <span className="rounded-md px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-muted">
          لیدها / قیف (۲)
        </span>
        <span className="rounded-md px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-muted">
          خط زمانی (۵)
        </span>
        <span className="rounded-md px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-muted">
          یادداشت‌ها (۳)
        </span>
        <span className="rounded-md px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-muted">
          فعالیت‌ها (۱)
        </span>
        <span className="rounded-md px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-muted">
          املاک مرتبط (۱)
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
        <div className="rounded-lg border p-3">
          <span className="font-semibold text-foreground">اطلاعات تماس</span>
          <p className="mt-1.5 text-muted-foreground">موبایل: ۰۹۱۲۳۴۵۶۷۸۹</p>
          <p className="text-muted-foreground">تلفن: ۰۲۱۲۲۰۰۹۹۸۸</p>
        </div>
        <div className="rounded-lg border p-3">
          <span className="font-semibold text-foreground">مشاور پیگیری</span>
          <p className="mt-1.5 font-medium text-foreground">امیرحسین رضایی</p>
          <p className="text-muted-foreground">مشاور ارشد فروش منطقه ۱</p>
        </div>
        <div className="rounded-lg border p-3">
          <span className="font-semibold text-foreground">برچسب‌ها و علایق</span>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <Badge variant="secondary" className="text-[10px]">نقد</Badge>
            <Badge variant="secondary" className="text-[10px]">پزشک</Badge>
            <Badge variant="secondary" className="text-[10px]">VIP</Badge>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. Customer Workflow Mockup                                                */
/* -------------------------------------------------------------------------- */
function CustomerWorkflowMockup() {
  const steps = [
    { num: "۱", title: "تماس ورودی / ثبت هویت", desc: "ثبت نام، موبایل یکتا و برچسب‌های خریدار در کمتر از ۱ دقیقه" },
    { num: "۲", title: "تطبیق هوشمند فایل", desc: "استفاده از هوش مصنوعی و دکمه پیشنهاد فایل (Match) برای کشف املاک متناسب" },
    { num: "۳", title: "هماهنگی و بازدید میدانی", desc: "ثبت فعالیت در خط زمانی و ارسال پیامک تایید به مشتری و مالک" },
    { num: "۴", title: "پیشروی در قیف فروش", desc: "ارتقای لید از تماس اولیه به مرحله علاقه‌مند و مذاکره" },
    { num: "۵", title: "اتاق معامله و عقد قرارداد", desc: "کلیک روی «ایجاد معامله» و صدور سند پیش‌نویس بدون ورود مجدد داده‌ها" },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-5 text-right">
      {steps.map((s, idx) => (
        <div key={idx} className="relative flex flex-col justify-between rounded-xl border border-primary/20 bg-card p-3.5 shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {s.num}
              </span>
              <span className="text-[10px] text-muted-foreground">گام {s.num}</span>
            </div>
            <h5 className="mt-2 text-xs font-bold text-foreground">{s.title}</h5>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{s.desc}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. Property Sale Matrix Mockup (Dynamic Fields per Property Type)          */
/* -------------------------------------------------------------------------- */
function PropertySaleMatrixMockup() {
  const cards = [
    {
      type: "آپارتمان و اداری",
      icon: Building2Icon,
      accent: "border-blue-500/40 bg-blue-500/5",
      badge: "ساختمانی / ارتفاعی",
      fields: [
        { label: "تعداد کل طبقات", value: "۶ طبقه" },
        { label: "واحد در طبقه", value: "تک‌واحدی" },
        { label: "طبقه این واحد", value: "طبقه ۴ (روبه‌نما)" },
        { label: "تعداد خواب و مستر", value: "۳ خواب (۲ مستر)" },
        { label: "مشخصات فنی", value: "آسانسور، پارکینگ سندی، انباری" },
      ],
      removed: "متراژ عرصه زمین و عرض گذر حذف می‌شود",
    },
    {
      type: "خانه و ویلایی",
      icon: HomeIcon,
      accent: "border-emerald-500/40 bg-emerald-500/5",
      badge: "عرصه + اعیان",
      fields: [
        { label: "متراژ عرصه زمین", value: "۴۵۰ متر مربع" },
        { label: "متراژ زیربنا", value: "۲۸۰ متر مفید" },
        { label: "نوع سازه ویلا", value: "تریپلکس با شاه‌نشین" },
        { label: "موقعیت ملک", value: "شهرکی برند با گیت نگهبانی" },
        { label: "آسانسور داخلی", value: "فعال (موتور هیدرولیک)" },
      ],
      removed: "شماره واحد و طبقات آپارتمانی حذف می‌شوند",
    },
    {
      type: "مغازه و تجاری",
      icon: CoinsIcon,
      accent: "border-amber-500/40 bg-amber-500/5",
      badge: "کسب و ویترین",
      fields: [
        { label: "عرض دهنه (ویترین)", value: "۵٫۵ متر بر اصلی" },
        { label: "طبقه مغازه", value: "همکف با ۵ متر ارتفاع سقف" },
        { label: "موقعیت تجاری", value: "بر خیابان اصلی پرتردد" },
        { label: "نوع حق تجاری", value: "ملکیت و سرقفلی کامل" },
        { label: "وضعیت کسب", value: "دایر و فعال (دارای تابلو)" },
      ],
      removed: "خواب، سال ساخت و سبک دیزاین مسکونی حذف می‌شوند",
    },
    {
      type: "زمین و کلنگی",
      icon: FileSpreadsheetIcon,
      accent: "border-purple-500/40 bg-purple-500/5",
      badge: "ضوابط شهرسازی",
      fields: [
        { label: "ابعاد هندسی", value: "بر ۱۲ متر در عمق ۳۰ متر" },
        { label: "عرض گذر", value: "کوچه ۱۶ متری بدون بن‌بست" },
        { label: "تراکم و سطح اشغال", value: "تراکم ۳۰۰٪ - اشغال ۶۰٪" },
        { label: "طبقات مجاز ساخت", value: "۵ طبقه روی پیلوت" },
        { label: "کاربری طرح تفصیلی", value: "مسکونی (R122) با دستور نقشه" },
      ],
      removed: "کلیه فیلدهای متریال داخلی و خواب‌ها حذف می‌شوند",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 text-right">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <div key={i} className={cn("rounded-xl border p-4 shadow-2xs", c.accent)}>
            <div className="flex items-center justify-between border-b pb-2.5">
              <span className="flex items-center gap-1.5 font-bold text-xs text-foreground">
                <Icon className="size-4 text-primary" />
                {c.type}
              </span>
              <Badge variant="outline" className="text-[10px]">{c.badge}</Badge>
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              {c.fields.map((f, fIdx) => (
                <div key={fIdx} className="flex justify-between rounded bg-card/80 px-2 py-1 ring-1 ring-border/40">
                  <span className="text-muted-foreground">{f.label}:</span>
                  <span className="font-semibold text-foreground">{f.value}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 border-t border-border/50 pt-2 text-[10px] text-muted-foreground">
              ⚡ <span className="font-medium">{c.removed}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. Property Pricing Calculator Mockup (Sale)                              */
/* -------------------------------------------------------------------------- */
function PropertyPricingCalculatorMockup() {
  return (
    <Card className="mx-auto max-w-xl border-border bg-card p-5 text-right shadow-sm">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <CalculatorIcon className="size-4 text-primary" />
            محاسبه‌گر مالی و قیمت‌گذاری کارشناسی (فروش)
          </h4>
          <p className="text-xs text-muted-foreground">محاسبه خودکار قیمت هر متر و درصد شرایط پرداخت</p>
        </div>
        <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs">
          فروش نقدی
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
        <div>
          <span className="text-muted-foreground">متراژ مفید زیربنا:</span>
          <div className="mt-1 flex h-9 items-center justify-between rounded-md border bg-muted/30 px-3 font-mono font-bold text-foreground">
            <span>180</span>
            <span className="text-[11px] text-muted-foreground">متر مربع</span>
          </div>
        </div>

        <div>
          <span className="text-muted-foreground">قیمت هر متر مربع:</span>
          <div className="mt-1 flex h-9 items-center justify-between rounded-md border border-primary/50 bg-primary/5 px-3 font-mono font-bold text-primary">
            <span>110,000,000</span>
            <span className="text-[11px] text-primary">تومان</span>
          </div>
        </div>

        <div className="sm:col-span-2">
          <span className="text-muted-foreground">قیمت کل معامله (محاسبه خودکار):</span>
          <div className="mt-1 flex h-11 items-center justify-between rounded-xl border-2 border-primary bg-primary/10 px-4">
            <span className="font-mono text-base font-extrabold text-primary">۱۹,۸۰۰,۰۰۰,۰۰۰</span>
            <span className="text-xs font-bold text-primary">نوزده میلیارد و هشتصد میلیون تومان</span>
          </div>
        </div>

        {/* Payment breakdown */}
        <div className="sm:col-span-2 mt-1 rounded-lg border border-dashed p-3">
          <span className="font-bold text-xs text-foreground">جدول شرایط پرداخت پیشنهادی:</span>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="rounded bg-muted/60 p-2">
              <span className="block text-muted-foreground">نقد پای قرارداد (۸۰٪)</span>
              <span className="font-mono font-bold text-foreground">۱۵٫۸۴ میلیارد</span>
            </div>
            <div className="rounded bg-muted/60 p-2">
              <span className="block text-muted-foreground">تحویل کلید (۱۰٪)</span>
              <span className="font-mono font-bold text-foreground">۱٫۹۸ میلیارد</span>
            </div>
            <div className="rounded bg-muted/60 p-2">
              <span className="block text-muted-foreground">سند در دفترخانه (۱۰٪)</span>
              <span className="font-mono font-bold text-foreground">۱٫۹۸ میلیارد</span>
            </div>
          </div>
        </div>

        <div className="sm:col-span-2 flex items-center justify-between rounded-md bg-amber-500/10 px-3 py-2 text-amber-700 dark:text-amber-400">
          <span className="font-medium">قابلیت تهاتر و معاوضه (Barter):</span>
          <Badge className="bg-amber-500 text-white text-[10px]">فعال (معاوضه با آپارتمان کوچک‌تر)</Badge>
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* 11. Property Rent Form Mockup                                              */
/* -------------------------------------------------------------------------- */
function PropertyRentFormMockup() {
  return (
    <Card className="mx-auto max-w-xl border-border bg-card p-5 text-right shadow-sm">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <CoinsIcon className="size-4 text-blue-500" />
            تنظیمات مالی رهن و اجاره و تبدیل عرف
          </h4>
          <p className="text-xs text-muted-foreground">الگوی قرارداد و فرمول تبدیل ودیعه به اجاره</p>
        </div>
        <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 text-xs">
          رهن و اجاره
        </Badge>
      </div>

      <div className="mt-4 space-y-3 text-xs">
        {/* Contract Type Pill */}
        <div>
          <span className="text-muted-foreground">نوع قرارداد اجاره:</span>
          <div className="mt-1.5 flex gap-2">
            <span className="rounded-md border border-border bg-background px-3 py-1 text-muted-foreground">
              رهن کامل
            </span>
            <span className="rounded-md border border-blue-500 bg-blue-500 text-white px-3 py-1 font-bold">
              ✓ رهن و اجاره متداول
            </span>
            <span className="rounded-md border border-border bg-background px-3 py-1 text-muted-foreground">
              اجاره با ودیعه کم
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="text-muted-foreground">مبلغ ودیعه (رهن):</span>
            <div className="mt-1 flex h-9 items-center justify-between rounded-md border px-3 font-mono font-bold">
              <span>1,500,000,000</span>
              <span className="text-muted-foreground">تومان</span>
            </div>
          </div>
          <div>
            <span className="text-muted-foreground">اجاره ماهانه:</span>
            <div className="mt-1 flex h-9 items-center justify-between rounded-md border px-3 font-mono font-bold">
              <span>25,000,000</span>
              <span className="text-muted-foreground">تومان</span>
            </div>
          </div>
        </div>

        {/* Convertible formula box */}
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-blue-600 dark:text-blue-400">قابلیت تبدیل رهن و اجاره:</span>
            <Badge className="bg-blue-500 text-white text-[10px]">نرخ عرف ۳ درصد</Badge>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
            هر ۱۰۰ میلیون تومان ودیعه معادل ۳ میلیون تومان اجاره ماهانه قابل تبدیل است.
            (امکان رهن کامل تا ۲ میلیارد و ۳۳۰ میلیون تومان).
          </p>
        </div>

        {/* Badges for occupancy conditions */}
        <div className="flex flex-wrap gap-2 pt-1">
          <Badge variant="secondary" className="gap-1 text-[11px]">
            ✓ تخلیه فوری آماده تحویل
          </Badge>
          <Badge variant="secondary" className="gap-1 text-[11px]">
            ✓ مبله کامل (فول فرنیش)
          </Badge>
          <Badge variant="secondary" className="gap-1 text-[11px]">
            ✓ حیوان خانگی مجاز
          </Badge>
          <Badge variant="secondary" className="gap-1 text-[11px]">
            شارژ ماهانه: ۲٫۵ میلیون
          </Badge>
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* 12. Property Pre-sale Timeline Mockup                                      */
/* -------------------------------------------------------------------------- */
function PropertyPresaleTimelineMockup() {
  return (
    <Card className="mx-auto max-w-xl border-border bg-card p-5 text-right shadow-sm">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <CalendarDaysIcon className="size-4 text-amber-500" />
            پرونده کارشناسی پیش‌فروش و زمان‌بندی اقساط
          </h4>
          <p className="text-xs text-muted-foreground">ثبت پروژه‌های در حال ساخت با زمان تحویل و اقساط ساختمانی</p>
        </div>
        <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 text-xs">
          پیش‌فروش
        </Badge>
      </div>

      <div className="mt-4 space-y-3.5 text-xs">
        {/* Project Header */}
        <div className="rounded-lg bg-muted/50 p-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-foreground">پروژه برج مسکونی روما</span>
            <span className="text-muted-foreground">سازنده: گروه ساختمانی مهرگان</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px]">
            <span>مرحله ساخت: سفت‌کاری و تأسیسات</span>
            <span className="font-bold text-amber-600 dark:text-amber-400">پیشرفت فیزیکی: ۶۵٪</span>
          </div>
          {/* Progress bar */}
          <div className="mt-1.5 h-2 w-full rounded-full bg-border overflow-hidden">
            <div className="h-full bg-amber-500 rounded-full" style={{ width: "65%" }} />
          </div>
        </div>

        {/* Delivery Horizon */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded border p-2.5">
            <span className="text-muted-foreground block text-[11px]">موعد تحویل تقریبی:</span>
            <span className="font-bold text-foreground">پاییز ۱۴۰۵ (۱۸ ماه آینده)</span>
          </div>
          <div className="rounded border p-2.5">
            <span className="text-muted-foreground block text-[11px]">وضعیت پروانه ساخت:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">دارای پروانه رسمی شهرداری</span>
          </div>
        </div>

        {/* Payment Installments */}
        <div className="rounded-xl border border-dashed p-3">
          <span className="font-bold text-xs text-foreground">طرح پرداخت اقساط ساختمانی:</span>
          <div className="mt-2 space-y-1.5 text-[11px]">
            <div className="flex justify-between border-b pb-1">
              <span>پیش‌پرداخت نقد (۴۰٪):</span>
              <span className="font-mono font-bold text-foreground">۳,۲۰۰,۰۰۰,۰۰۰ تومان</span>
            </div>
            <div className="flex justify-between border-b pb-1">
              <span>۸ قسط فصلی (۴۰٪):</span>
              <span className="font-mono font-bold text-foreground">هر قسط ۴۰۰,۰۰۰,۰۰۰ تومان</span>
            </div>
            <div className="flex justify-between border-b pb-1">
              <span>زمان تحویل کلید (۱۰٪):</span>
              <span className="font-mono font-bold text-foreground">۸۰۰,۰۰۰,۰۰۰ تومان</span>
            </div>
            <div className="flex justify-between">
              <span>زمان انتقال سند (۱۰٪):</span>
              <span className="font-mono font-bold text-foreground">۸۰۰,۰۰۰,۰۰۰ تومان</span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* 13. Property Participation Stepper Mockup                                  */
/* -------------------------------------------------------------------------- */
function PropertyParticipationStepperMockup() {
  const steps = [
    { num: "۱", label: "اطلاعات پایه", active: false },
    { num: "۲", label: "موقعیت و زمین", active: false },
    { num: "۳", label: "مالکین و وراث", active: true },
    { num: "۴", label: "شرایط مشارکت", active: false },
    { num: "۵", label: "مدارک و پروانه", active: false },
  ];

  return (
    <Card className="mx-auto max-w-xl border-border bg-card p-5 text-right shadow-sm">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <SlidersIcon className="size-4 text-purple-500" />
            ویزارد اختصاصی ۵ مرحله‌ای مشارکت در ساخت
          </h4>
          <p className="text-xs text-muted-foreground">فرآیند تخصصی تجمیع املاک کلنگی و توافق سازنده با مالکان</p>
        </div>
        <Badge className="bg-purple-500/15 text-purple-600 dark:text-purple-400 text-xs">
          مشارکت در ساخت
        </Badge>
      </div>

      {/* Stepper Header */}
      <div className="mt-3 flex items-center justify-between border-b pb-3">
        {steps.map((st, i) => (
          <div key={i} className="flex flex-col items-center gap-1 text-center">
            <div
              className={cn(
                "flex size-6 items-center justify-center rounded-full text-xs font-bold",
                st.active
                  ? "bg-purple-600 text-white ring-4 ring-purple-600/20"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {st.num}
            </div>
            <span className={cn("text-[10px]", st.active ? "font-bold text-purple-600 dark:text-purple-400" : "text-muted-foreground")}>
              {st.label}
            </span>
          </div>
        ))}
      </div>

      {/* Step 3 & 4 Highlights */}
      <div className="mt-4 space-y-3 text-xs">
        <div className="rounded-lg bg-muted/40 p-3">
          <span className="font-bold text-foreground">گام ۳: جدول مشخصات مالکین (۳ ورثه ثبت‌شده):</span>
          <div className="mt-2 space-y-1 text-[11px]">
            <div className="flex justify-between rounded bg-card px-2 py-1">
              <span>۱. حاج علی‌اصغر توکلی (وراثت پدری)</span>
              <span className="font-mono font-bold text-purple-600 dark:text-purple-400">قدرالسهم: ۵۰٪</span>
            </div>
            <div className="flex justify-between rounded bg-card px-2 py-1">
              <span>۲. فاطمه توکلی (احد از وراث)</span>
              <span className="font-mono font-bold text-purple-600 dark:text-purple-400">قدرالسهم: ۲۵٪</span>
            </div>
            <div className="flex justify-between rounded bg-card px-2 py-1">
              <span>۳. مریم توکلی (احد از وراث)</span>
              <span className="font-mono font-bold text-purple-600 dark:text-purple-400">قدرالسهم: ۲۵٪</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-3">
          <span className="font-bold text-foreground">گام ۴: شرایط تسهیم و بلاعوض:</span>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded bg-card p-2 text-center">
              <span className="text-muted-foreground block">سهم مالک : سهم سازنده</span>
              <span className="font-bold text-purple-600 dark:text-purple-400 font-mono text-sm">۶۰ ٪ به ۴۰ ٪</span>
            </div>
            <div className="rounded bg-card p-2 text-center">
              <span className="text-muted-foreground block">مبلغ بلاعوض اسکان</span>
              <span className="font-bold text-foreground font-mono text-sm">۲٫۵ میلیارد تومان</span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* 14. Property Divar Generator Mockup                                        */
/* -------------------------------------------------------------------------- */
function PropertyDivarGeneratorMockup() {
  return (
    <Card className="mx-auto max-w-xl border-border bg-card p-5 text-right shadow-sm">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <SparklesIcon className="size-4 text-emerald-500" />
            دستیار هوشمند تولید آگهی دیوار و شیپور
          </h4>
          <p className="text-xs text-muted-foreground">تولید متن تبلیغاتی ترغیب‌کننده با پالایش تضمینی حریم خصوصی</p>
        </div>
        <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs">
          آماده انتشار
        </Badge>
      </div>

      <div className="mt-4 space-y-3 text-xs">
        {/* Title */}
        <div>
          <span className="text-muted-foreground text-[11px]">عنوان استاندارد دیوار:</span>
          <div className="mt-1 rounded-md border bg-muted/40 p-2 font-bold text-foreground">
            آپارتمان ۱۸۰ متری ۳ خواب تک‌واحدی نیاوران (فول مشاعات هتلینگ)
          </div>
        </div>

        {/* Ad Body */}
        <div>
          <span className="text-muted-foreground text-[11px]">متن آگهی تولیدشده خودکار:</span>
          <div className="mt-1 rounded-md border bg-muted/20 p-3 leading-relaxed text-foreground/90 space-y-1.5 font-sans">
            <p className="font-bold text-primary">⚜️ برترین سازه مهندسی منطقه ۱ نیاوران ⚜️</p>
            <p>▫️ ۱۸۰ متر زیربنای مهندسی بدون ۱ سانت پرتی</p>
            <p>▫️ ۳ خواب استاندارد همراه با ۲ خواب مستر کینگ</p>
            <p>▫️ طبقه ۴ از ۶ طبقه تک‌واحدی با نورگیری عالی جنوب و شمال</p>
            <p>▫️ مشاعات کامل: لابی مبله مجلل، سالن اجتماعات، روف‌گاردن و ۲ پارکینگ سندی</p>
            <p>▫️ سند تک‌برگ شخصی آماده انتقال قطعی</p>
            <p className="pt-1 text-muted-foreground">کارشناس تخصصی منطقه: مهندس رضایی</p>
          </div>
        </div>

        {/* Privacy Shield Note */}
        <div className="flex items-center justify-between rounded-lg bg-emerald-500/10 px-3 py-2 text-emerald-800 dark:text-emerald-300">
          <span className="flex items-center gap-1.5 text-[11px] font-medium">
            <ShieldCheckIcon className="size-3.5 text-emerald-600" />
            امنیت تضمینی: پلاک، شماره واحد، نام مالک و نگهبان فیلتر شدند.
          </span>
          <span className="flex items-center gap-1 font-bold text-primary cursor-pointer hover:underline">
            <CopyIcon className="size-3" /> کپی متن
          </span>
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* 15. Property Printable Sheet Mockup (A4 Sheet & ZIP)                       */
/* -------------------------------------------------------------------------- */
function PropertySheetMockup() {
  return (
    <Card className="mx-auto max-w-xl border-border bg-card p-5 text-right shadow-sm">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <PrinterIcon className="size-4 text-primary" />
            شناسنامه کارشناسی رسمی ملک (نسخه چاپی A4)
          </h4>
          <p className="text-xs text-muted-foreground">خروجی شکیل جهت ارائه در اتاق مذاکره با خریداران VIP</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-semibold text-foreground">
            <DownloadIcon className="size-3 text-primary" /> ZIP تصاویر
          </span>
          <span className="flex items-center gap-1 rounded-md bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow-xs">
            <PrinterIcon className="size-3" /> چاپ شناسنامه
          </span>
        </div>
      </div>

      {/* Mini Sheet Preview */}
      <div className="mt-3.5 rounded-xl border border-primary/20 bg-muted/20 p-4 text-xs space-y-3">
        {/* Header with Agency branding */}
        <div className="flex items-center justify-between border-b border-primary/20 pb-2">
          <div>
            <span className="font-extrabold text-sm text-primary">آژانس املاک مدرن ایران</span>
            <span className="block text-[10px] text-muted-foreground">شناسنامه کارشناسی مشخصات فنی ملک</span>
          </div>
          <div className="text-left font-mono text-[11px]">
            <span className="text-muted-foreground">کد فایل: </span>
            <span className="font-bold text-foreground">AML-9042</span>
          </div>
        </div>

        {/* Content rows */}
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded bg-card p-2">
            <span className="text-muted-foreground">موقعیت: </span>
            <span className="font-semibold text-foreground">تهران، نیاوران، خیابان یاسر</span>
          </div>
          <div className="rounded bg-card p-2">
            <span className="text-muted-foreground">قیمت اعلامی: </span>
            <span className="font-bold text-primary font-mono">۱۹,۸۰۰,۰۰۰,۰۰۰ تومان</span>
          </div>
          <div className="rounded bg-card p-2">
            <span className="text-muted-foreground">متراژ و خواب: </span>
            <span className="font-semibold text-foreground">۱۸۰ متر · ۳ خواب (۲ مستر)</span>
          </div>
          <div className="rounded bg-card p-2">
            <span className="text-muted-foreground">وضعیت سند: </span>
            <span className="font-semibold text-foreground">تک‌برگ عرصه و اعیان شخصی</span>
          </div>
        </div>

        <p className="text-[10px] text-muted-foreground text-center">
          «برگه کارشناسی رسمی به همراه تصاویر و پلان مهندسی بدون نمایش اطلاعات خصوصی مالک چاپ می‌شود.»
        </p>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* 16. Lead Concept Diagram Mockup (Customer -> Multiple Leads -> Deal)      */
/* -------------------------------------------------------------------------- */
function LeadConceptDiagramMockup() {
  return (
    <div className="flex flex-col items-center justify-center gap-5 py-2 text-right">
      {/* Central Customer Node */}
      <div className="relative z-10 w-full max-w-lg rounded-2xl border-2 border-primary/40 bg-card p-4 text-center shadow-md ring-4 ring-primary/10">
        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow">
          <UserCheckIcon className="size-6" />
        </div>
        <span className="inline-block rounded-full bg-primary/10 px-3 py-0.5 text-xs font-bold text-primary">
          هویت مرکزی مشتری (Customer)
        </span>
        <h4 className="mt-1 font-bold text-base text-foreground">دکتر علیرضا افشار</h4>
        <p className="text-xs text-muted-foreground">
          یک پرونده واحد و پایدار در CRM · شماره تماس: ۰۹۱۲***۸۸۴۰ · تگ: سرمایه‌گذار
        </p>
      </div>

      {/* Downward Fork Indicator */}
      <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <span>انشعاب تقاضاهای مستقل این مشتری</span>
        <span className="font-mono text-primary">↓</span>
      </div>

      {/* Leads Grid */}
      <div className="grid w-full max-w-2xl grid-cols-1 gap-4 md:grid-cols-2">
        {/* Lead 1: Buy Apartment */}
        <div className="relative rounded-2xl border-2 border-amber-500/40 bg-card p-4 shadow-sm ring-2 ring-amber-500/10">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-400">
              سرنخ تقاضای ۱: خرید آپارتمان
            </span>
            <Badge variant="outline" className="border-amber-500/40 text-[10px] text-amber-600">
              در حال مذاکره
            </Badge>
          </div>
          <div className="mt-2.5 space-y-1 text-xs">
            <p className="font-semibold text-foreground">قصد: خرید مسکونی ۳ خواب</p>
            <p className="text-muted-foreground">محدوده: نیاوران، فرمانیه، کامرانیه</p>
            <p className="font-mono font-bold text-amber-600 dark:text-amber-400">
              سقف بودجه: ۲۲,۰۰۰,۰۰۰,۰۰۰ تومان
            </p>
            <p className="text-[11px] text-muted-foreground">
              فایل‌های منطبق شده: ۲ ملک (کد AML-9042 و AML-8812)
            </p>
          </div>

          {/* Jump to Deal Indicator */}
          <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-800 dark:text-emerald-300">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-bold">
                <HandshakeIcon className="size-3.5 text-emerald-600" />
                ارتقا به پرونده معامله:
              </span>
              <span className="font-mono font-semibold">مبایعه‌نامه شماره ۴۰۹</span>
            </div>
            <p className="mt-1 text-[10px] text-muted-foreground">
              تعهدات مالی، چک‌های صیادی و تاریخ دفترخانه در اتاق معاملات پیگیری می‌شود.
            </p>
          </div>
        </div>

        {/* Lead 2: Rent Commercial */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="rounded-md bg-blue-500/15 px-2 py-0.5 text-[11px] font-bold text-blue-700 dark:text-blue-400">
              سرنخ تقاضای ۲: رهن دفتر کار
            </span>
            <Badge variant="outline" className="text-[10px] text-muted-foreground">
              تماس گرفته شد
            </Badge>
          </div>
          <div className="mt-2.5 space-y-1 text-xs">
            <p className="font-semibold text-foreground">قصد: رهن و اجاره اداری</p>
            <p className="text-muted-foreground">محدوده: جردن، ونک (موقعیت اداری)</p>
            <p className="font-mono font-bold text-primary">
              سقف ودیعه: ۲,۵۰۰,۰۰۰,۰۰۰ تومان
            </p>
            <p className="text-[11px] text-muted-foreground">
              در حال جستجو و ارزیابی فایل‌های اداری جدید
            </p>
          </div>
          <div className="mt-3 rounded-lg bg-muted/40 p-2 text-center text-[10px] text-muted-foreground">
            «بدون تداخل با تقاضای مسکونی مشتری، به‌طور موازی پیگیری می‌شود»
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 17. Lead Form Mockup (Detailed Lead Registration)                           */
/* -------------------------------------------------------------------------- */
function LeadFormMockup() {
  return (
    <Card className="mx-auto max-w-xl border-border bg-card p-5 text-right shadow-sm">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <KanbanIcon className="size-4 text-primary" />
            فرم ثبت سرنخ تقاضا در قیف فروش
          </h4>
          <p className="text-xs text-muted-foreground">
            تدقیق مشخصات ملک درخواستی، سقف مالی و مناطق هدف متقاضی
          </p>
        </div>
        <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
          مرحله: جدید (NEW)
        </Badge>
      </div>

      <div className="mt-4 space-y-3.5 text-xs">
        {/* Row 1: Customer & Intent */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="font-semibold text-foreground">مشتری متقاضی:</label>
            <div className="rounded-lg border border-border bg-muted/30 p-2 font-medium text-foreground">
              مهندس کامران سهرابی (۰۹۱۲***۵۵۱۲)
            </div>
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-foreground">نوع قصد معامله:</label>
            <div className="flex gap-2">
              <span className="flex-1 rounded-lg border border-primary bg-primary/10 p-2 text-center font-bold text-primary">
                خرید نقدی (BUY)
              </span>
              <span className="flex-1 rounded-lg border border-border bg-card p-2 text-center text-muted-foreground">
                رهن و اجاره (RENT)
              </span>
            </div>
          </div>
        </div>

        {/* Row 2: Budget */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="font-semibold text-foreground">حداکثر سقف بودجه:</label>
            <div className="rounded-lg border border-primary/40 bg-card p-2 font-mono font-bold text-primary">
              ۱۸,۵۰۰,۰۰۰,۰۰۰ تومان
            </div>
            <span className="text-[10px] text-muted-foreground">معادل: ۱۸ میلیارد و ۵۰۰ میلیون تومان</span>
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-foreground">منبع ورودی لید:</label>
            <div className="rounded-lg border border-border bg-card p-2 text-muted-foreground">
              آگهی دیوار (تماس مستقیم با فایل نیاوران)
            </div>
          </div>
        </div>

        {/* Row 3: Preferred Areas & Property Types */}
        <div className="space-y-1">
          <label className="font-semibold text-foreground">محله‌ها و مناطق مورد نظر:</label>
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-card p-2">
            <span className="flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
              فرمانیه <span className="opacity-60">×</span>
            </span>
            <span className="flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
              کامرانیه <span className="opacity-60">×</span>
            </span>
            <span className="flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
              نیاوران <span className="opacity-60">×</span>
            </span>
            <span className="text-[11px] text-muted-foreground">+ افزودن با اینتر...</span>
          </div>
        </div>

        {/* Row 4: Area & Rooms */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="font-semibold text-foreground">بازه متراژ زیربنا:</label>
            <div className="rounded-lg border border-border bg-card p-2 text-muted-foreground font-mono">
              از ۱۵۰ تا ۲۱۰ متر
            </div>
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-foreground">حداقل تعداد خواب:</label>
            <div className="rounded-lg border border-border bg-card p-2 text-muted-foreground">
              ۳ خواب (حداقل ۱ مستر)
            </div>
          </div>
        </div>

        {/* Verified Contact Note */}
        <div className="flex items-center justify-between rounded-lg bg-emerald-500/10 px-3 py-2 text-emerald-800 dark:text-emerald-300">
          <span className="flex items-center gap-1.5 text-[11px]">
            <CheckCircle2Icon className="size-3.5 text-emerald-600" />
            حفاظت اطلاعات: هویت متقاضی برای مشاور مسئول تایید و محفوظ شد.
          </span>
          <span className="font-bold text-primary">ذخیره و ورود به قیف ←</span>
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* 18. Lead Pipeline Funnel Mockup (6 Pipeline Stages)                         */
/* -------------------------------------------------------------------------- */
function LeadPipelineFunnelMockup() {
  interface MockLeadItem {
    name: string;
    intent: string;
    area: string;
    budget: string;
    match?: string;
    dealReady?: boolean;
  }

  interface MockStage {
    id: string;
    title: string;
    count: number;
    color: string;
    leads: MockLeadItem[];
  }

  const stages: MockStage[] = [
    {
      id: "NEW",
      title: "جدید (خام)",
      count: 14,
      color: "border-blue-500/40 bg-blue-500/5 text-blue-600",
      leads: [
        { name: "خانم صادقی", intent: "خرید مسکونی", area: "پاسداران", budget: "۱۲ م.ت" },
        { name: "مهندس نوری", intent: "رهن آپارتمان", area: "سعادت‌آباد", budget: "۲ م.ت" },
      ],
    },
    {
      id: "CONTACTED",
      title: "تماس گرفته شد",
      count: 9,
      color: "border-amber-500/40 bg-amber-500/5 text-amber-600",
      leads: [
        { name: "دکتر بهرامی", intent: "خرید ویلا", area: "لواسان", budget: "۳۵ م.ت" },
      ],
    },
    {
      id: "INTERESTED",
      title: "علاقه‌مند",
      count: 6,
      color: "border-purple-500/40 bg-purple-500/5 text-purple-600",
      leads: [
        { name: "آقای کمالی", intent: "خرید اداری", area: "ونک", budget: "۱۵ م.ت", match: "۳ ملک منطبق" },
      ],
    },
    {
      id: "NEGOTIATION",
      title: "در حال مذاکره",
      count: 4,
      color: "border-orange-500/40 bg-orange-500/5 text-orange-600",
      leads: [
        { name: "مهندس سهرابی", intent: "خرید مسکونی", area: "نیاوران", budget: "۱۸.۵ م.ت", dealReady: true },
      ],
    },
    {
      id: "CLOSED",
      title: "بسته شد (موفق)",
      count: 5,
      color: "border-emerald-500/40 bg-emerald-500/5 text-emerald-600",
      leads: [
        { name: "دکتر افشار", intent: "قرارداد منعقد شد", area: "فرمانیه", budget: "کمیسیون ۱۸۰ م.ت" },
      ],
    },
    {
      id: "LOST",
      title: "از دست رفته",
      count: 3,
      color: "border-rose-500/40 bg-rose-500/5 text-rose-600",
      leads: [
        { name: "آقای یزدانی", intent: "انصراف متقاضی", area: "تغییر شهر", budget: "بایگانی" },
      ],
    },
  ];

  return (
    <div className="space-y-3 text-right">
      {/* Metrics Bar */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 text-center">
        {stages.map((st) => (
          <div
            key={st.id}
            className={cn(
              "rounded-xl border p-2.5 shadow-2xs transition-all",
              st.color,
            )}
          >
            <span className="block text-[11px] font-semibold">{st.title}</span>
            <span className="block font-mono text-base font-extrabold tabular-nums">
              {st.count}
            </span>
          </div>
        ))}
      </div>

      {/* Kanban Board Simulation */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stages.slice(0, 3).map((st) => (
          <div key={st.id} className="rounded-xl border border-border bg-card/60 p-3 shadow-2xs">
            <div className="flex items-center justify-between border-b pb-2 text-xs font-bold text-foreground">
              <span>{st.title}</span>
              <Badge variant="secondary" className="font-mono text-[10px]">
                {st.count} لید
              </Badge>
            </div>
            <div className="mt-2.5 space-y-2">
              {st.leads.map((lead, lIdx) => (
                <div
                  key={lIdx}
                  className="rounded-lg border border-border/80 bg-card p-2.5 text-xs shadow-2xs hover:border-primary/50 transition-colors"
                >
                  <div className="flex items-center justify-between font-semibold text-foreground">
                    <span>{lead.name}</span>
                    <span className="font-mono text-primary font-bold">{lead.budget}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{lead.intent} · {lead.area}</span>
                    {lead.match && (
                      <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                        ✨ {lead.match}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 19. Lead Smart Match Mockup (AI Matchmaking Desk)                         */
/* -------------------------------------------------------------------------- */
function LeadSmartMatchMockup() {
  return (
    <Card className="mx-auto max-w-xl border-border bg-card p-5 text-right shadow-sm">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <div className="flex items-center gap-2">
            <SparklesIcon className="size-4 text-primary" />
            <h4 className="font-bold text-sm text-foreground">
              میز پیشنهاد و تطابق هوشمند فایل (Smart Match Desk)
            </h4>
          </div>
          <p className="text-xs text-muted-foreground">
            تطبیق بلادرنگ بودجه و خواسته لید با کل بانک املاک آژانس
          </p>
        </div>
        <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
          موتور تطبیق فعال
        </Badge>
      </div>

      {/* Progress Curtain Simulation */}
      <div className="mt-3.5 rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs space-y-1.5">
        <div className="flex items-center justify-between font-semibold text-foreground">
          <span className="flex items-center gap-1.5 text-primary">
            <CheckCircle2Icon className="size-3.5" />
            خوانش بودجه و قصد لید (۱۸.۵ میلیارد · خرید آپارتمان ۳ خواب)
          </span>
          <span className="font-mono text-[11px] text-emerald-600">۱۰۰٪</span>
        </div>
        <div className="flex items-center justify-between font-semibold text-foreground">
          <span className="flex items-center gap-1.5 text-primary">
            <CheckCircle2Icon className="size-3.5" />
            تطابق مناطق و متراژ (نیاوران، فرمانیه · ۱۶۰ تا ۲۲۰ متر)
          </span>
          <span className="font-mono text-[11px] text-emerald-600">۱۰۰٪</span>
        </div>
      </div>

      {/* Ranked Candidate Results */}
      <div className="mt-3.5 space-y-2.5">
        <span className="block text-xs font-bold text-foreground">
          بهترین فایل‌های کاندیدا (رتبه‌بندی شده با بالاترین درصد هم‌خوانی):
        </span>

        {/* Candidate 1 */}
        <div className="rounded-xl border-2 border-emerald-500/40 bg-card p-3 shadow-xs ring-2 ring-emerald-500/10">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-emerald-500 text-white font-mono px-1.5 py-0.5 text-[10px] font-bold">
                  رتبه ۱
                </span>
                <span className="font-bold text-xs text-foreground">
                  ۱۸۰ متری نوساز تک‌واحدی نیاوران (یاسر)
                </span>
                <Badge variant="outline" className="border-emerald-500 text-emerald-600 text-[10px]">
                  ۹۸٪ تطابق
                </Badge>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                کد فایل: AML-9042 · ۳ خواب (۲ مستر) · لابی مجلل · سند تک‌برگ شخصی
              </p>
            </div>
            <span className="font-mono font-extrabold text-xs text-primary">
              ۱۹,۸۰۰ م.ت
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-border/60 pt-2 text-xs">
            <span className="text-[11px] text-muted-foreground">
              مالک: حاج‌آقا معتمدی · قیمت قابل مذاکره تا ۱۸.۵ میلیارد
            </span>
            <span className="flex items-center gap-1 font-bold text-emerald-600">
              <CheckIcon className="size-3.5" /> انتخاب شده
            </span>
          </div>
        </div>

        {/* Candidate 2 */}
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-muted text-muted-foreground font-mono px-1.5 py-0.5 text-[10px]">
                  رتبه ۲
                </span>
                <span className="font-semibold text-xs text-foreground">
                  ۱۷۵ متری برج‌باغ کامرانیه شمالی
                </span>
                <Badge variant="outline" className="text-[10px] text-muted-foreground">
                  ۹۱٪ تطابق
                </Badge>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                کد فایل: AML-8812 · ۳ خواب · طبقه ۷ دید ابدی · استخر سونا جکوزی
              </p>
            </div>
            <span className="font-mono font-bold text-xs text-foreground">
              ۲۱,۵۰۰ م.ت
            </span>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs">
        <span className="text-muted-foreground text-[11px]">
          ۱ ملک جهت پیشنهاد به متقاضی انتخاب شد
        </span>
        <div className="flex gap-2">
          <span className="rounded-lg border border-border bg-background px-3 py-1 font-semibold text-muted-foreground">
            افزودن به قبلی (Merge)
          </span>
          <span className="rounded-lg bg-primary px-3 py-1 font-bold text-primary-foreground shadow-xs">
            ذخیره و ارسال به متقاضی
          </span>
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* 20. Lead Activity Scheduler Mockup (Follow-up Loop)                         */
/* -------------------------------------------------------------------------- */
function LeadActivitySchedulerMockup() {
  return (
    <Card className="mx-auto max-w-xl border-border bg-card p-5 text-right shadow-sm">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <BellRingIcon className="size-4 text-amber-500" />
            زمان‌بندی پیگیری و ثبت فعالیت روی سرنخ
          </h4>
          <p className="text-xs text-muted-foreground">
            جلوگیری از سرد شدن متقاضی و یادآوری منظم سررسیدها
          </p>
        </div>
        <Badge variant="outline" className="border-amber-500/40 text-amber-600 text-xs">
          هشدار ۴۸ ساعت
        </Badge>
      </div>

      <div className="mt-4 space-y-3 text-xs">
        {/* Activity Type Picker */}
        <div className="space-y-1">
          <label className="font-semibold text-foreground">نوع فعالیت بعدی:</label>
          <div className="grid grid-cols-3 gap-2">
            <div className="flex items-center justify-center gap-1.5 rounded-lg border border-primary bg-primary/10 p-2 font-bold text-primary">
              <PhoneCallIcon className="size-3.5" />
              تماس تلفنی
            </div>
            <div className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card p-2 text-muted-foreground">
              <EyeIcon className="size-3.5" />
              بازدید حضوری
            </div>
            <div className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card p-2 text-muted-foreground">
              <HandshakeIcon className="size-3.5" />
              جلسه در آژانس
            </div>
          </div>
        </div>

        {/* Due Date & Time */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="font-semibold text-foreground">تاریخ سررسید:</label>
            <div className="flex items-center justify-between rounded-lg border border-border bg-card p-2">
              <span className="font-mono">۱۴۰۴/۰۶/۲۹ (فردا)</span>
              <CalendarDaysIcon className="size-3.5 text-muted-foreground" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-foreground">ساعت ترجیحی تماس:</label>
            <div className="flex items-center justify-between rounded-lg border border-border bg-card p-2">
              <span className="font-mono">۱۷:۳۰ عصر</span>
              <ClockIcon className="size-3.5 text-muted-foreground" />
            </div>
          </div>
        </div>

        {/* Action Notes */}
        <div className="space-y-1">
          <label className="font-semibold text-foreground">دستور کار پیگیری:</label>
          <div className="rounded-lg border border-border bg-muted/20 p-2.5 text-muted-foreground leading-relaxed">
            «هماهنگی بازدید دوم به همراه همسر متقاضی از فایل تک‌واحدی ۱۸۰ متری نیاوران با کلید دفتر.»
          </div>
        </div>

        {/* Notification Alert */}
        <div className="flex items-center justify-between rounded-lg bg-amber-500/10 px-3 py-2 text-amber-800 dark:text-amber-300">
          <span className="text-[11px] font-medium">
            🔔 یادآور خودکار در تقویم کاری مشاور و نوار اعلان‌های بالای سامانه ثبت شد.
          </span>
          <span className="font-bold text-primary">تایید زمان‌بندی</span>
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* 21. Lead Conversion to Deal Mockup (Handshake to Deal)                     */
/* -------------------------------------------------------------------------- */
function LeadConversionDealMockup() {
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-card p-5 text-right shadow-sm">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <HandshakeIcon className="size-4 text-emerald-600" />
            جهش از مرحله مذاکره به پرونده رسمی معامله (Lead to Deal)
          </h4>
          <p className="text-xs text-muted-foreground">
            انتقال بی‌وقفه اطلاعات متقاضی و ملک به اتاق قرارداد بدون دوباره‌کاری
          </p>
        </div>
        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs">
          آماده انعقاد مبایعه‌نامه
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Source Lead Box */}
        <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between font-bold text-orange-700 dark:text-orange-400">
            <span>سرنخ در حال مذاکره:</span>
            <Badge variant="outline" className="text-[10px] border-orange-500/40 text-orange-600">
              NEGOTIATION
            </Badge>
          </div>
          <p className="text-foreground">
            <span className="text-muted-foreground">خریدار: </span>
            مهندس کامران سهرابی
          </p>
          <p className="text-foreground">
            <span className="text-muted-foreground">ملک منتخب: </span>
            ۱۸۰ متری نیاوران (کد AML-9042)
          </p>
          <p className="text-foreground">
            <span className="text-muted-foreground">سقف بودجه اعلامی: </span>
            ۱۸.۵ میلیارد تومان
          </p>
          <div className="pt-2 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow">
              <HandshakeIcon className="size-3.5" />
              کلیک روی «ایجاد معامله»
            </span>
          </div>
        </div>

        {/* Target Deal Box */}
        <div className="rounded-xl border-2 border-emerald-500/40 bg-card p-3.5 space-y-2 text-xs ring-2 ring-emerald-500/10">
          <div className="flex items-center justify-between font-bold text-emerald-700 dark:text-emerald-400">
            <span>پرونده مالی معامله (/deals):</span>
            <Badge className="bg-emerald-600 text-white text-[10px]">اتاق نشست</Badge>
          </div>
          <p className="text-foreground">
            <span className="text-muted-foreground">طرف اول (فروشنده): </span>
            حاج‌آقا معتمدی
          </p>
          <p className="text-foreground">
            <span className="text-muted-foreground">طرف دوم (خریدار): </span>
            مهندس کامران سهرابی
          </p>
          <p className="text-foreground font-mono font-bold text-primary">
            <span className="text-muted-foreground font-sans font-normal">ثمن نهایی: </span>
            ۱۸,۵۰۰,۰۰۰,۰۰۰ تومان
          </p>
          <div className="rounded bg-muted/40 p-2 text-[10px] text-muted-foreground text-center">
            «کمیسیون ۱٪ طرفین و تاریخ تحویل سند در دفترخانه تنظیم شد.»
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 22. Lead Consultant Mindmap Mockup (Best Practices)                         */
/* -------------------------------------------------------------------------- */
function LeadConsultantMindmapMockup() {
  const steps = [
    {
      num: "۱",
      title: "قانون طلایی ۵ دقیقه",
      desc: "تماس با لید ورودی در کمتر از ۵ دقیقه شانس پاسخگویی را تا ۴ برابر بالا می‌برد.",
    },
    {
      num: "۲",
      title: "کشف انگیزه و بودجه پنهان",
      desc: "پرسیدن سوالات استراتژیک در خصوص نقدینگی حاضر، وام و فروش ملک قبلی.",
    },
    {
      num: "۳",
      title: "ارائه حداکثر ۳ گزینه هدفمند",
      desc: "ارسال بیش از ۳ فایل باعث فلج تصمیم‌گیری (Choice Paralysis) خریدار می‌شود.",
    },
    {
      num: "۴",
      title: "همراهی در بازدید و ثبت نظر درجا",
      desc: "ثبت فوری نظرات خریدار بلافاصله بعد از پیاده شدن از آسانسور.",
    },
    {
      num: "۵",
      title: "هدایت به اتاق جلسه (نشست)",
      desc: "فشار منطقی روی نقاط مشترک مالک و خریدار جهت رزرو زمان امضای مبایعه‌نامه.",
    },
  ];

  return (
    <div className="rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b pb-2.5">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <TrendingUpIcon className="size-4 text-primary" />
            فرمول ۵ مرحله‌ای تبدیل لید به قرارداد موفق
          </h4>
          <p className="text-xs text-muted-foreground">
            دستورالعمل رفتاری برترین مشاوران املاک در چرخه هدایت تقاضا
          </p>
        </div>
        <Badge variant="secondary" className="font-mono text-xs">
          Best Practices
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
        {steps.map((st) => (
          <div
            key={st.num}
            className="flex flex-col justify-between rounded-xl border border-border/80 bg-muted/20 p-3 text-xs space-y-1.5 transition-all hover:border-primary/40"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-6 items-center justify-center rounded-lg bg-primary font-mono text-xs font-bold text-primary-foreground">
                {st.num}
              </span>
              <span className="text-[10px] text-muted-foreground">گام {st.num}</span>
            </div>
            <h5 className="font-bold text-foreground text-xs">{st.title}</h5>
            <p className="text-[11px] text-muted-foreground leading-relaxed">{st.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 21. Activity Hub Flow Mockup                                                */
/* -------------------------------------------------------------------------- */
function ActivityHubFlowMockup() {
  return (
    <div className="flex flex-col items-center justify-center gap-6 py-2">
      {/* Central Hub Card */}
      <div className="relative z-10 w-full max-w-lg rounded-2xl border-2 border-rose-500/40 bg-card p-5 text-center shadow-lg ring-4 ring-rose-500/10">
        <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-md">
          <BellRingIcon className="size-7" />
        </div>
        <div className="flex items-center justify-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">شناسه یکتای فعالیت: #ACT-2094</span>
          <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20">
            هسته اتصال ۴ جانبه (Activity Hub)
          </Badge>
        </div>
        <h4 className="mt-2 text-lg font-bold">بازدید واحد ۱۸۵ متری نیاوران با دکتر رادمنش</h4>
        <p className="mt-1 text-xs text-muted-foreground">
          پنج‌شنبه ۲۹ شهریور ساعت ۱۷:۳۰ · اولویت فوری · وضعیت: در انتظار انجام
        </p>
      </div>

      {/* 4 Surrounding Connected Nodes */}
      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Node 1: Customer */}
        <div className="relative rounded-xl border border-blue-500/30 bg-blue-500/5 p-4 text-right shadow-sm transition-all hover:border-blue-500/60">
          <div className="flex items-center justify-between">
            <span className="flex size-7 items-center justify-center rounded-lg bg-blue-500/20 text-blue-600 dark:text-blue-400">
              <UserIcon className="size-4" />
            </span>
            <Badge variant="outline" className="text-[10px] text-blue-600 border-blue-500/30">
              طرف اول (متقاضی)
            </Badge>
          </div>
          <h5 className="mt-2 text-sm font-bold text-foreground">دکتر علیرضا رادمنش</h5>
          <p className="mt-1 text-xs text-muted-foreground">مشتری خریدار VIP با بودجه نقد ۳۵ میلیارد</p>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-blue-600 font-mono" dir="ltr">
            0912 345 6789
          </div>
        </div>

        {/* Node 2: Lead */}
        <div className="relative rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-right shadow-sm transition-all hover:border-amber-500/60">
          <div className="flex items-center justify-between">
            <span className="flex size-7 items-center justify-center rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400">
              <TrendingUpIcon className="size-4" />
            </span>
            <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-500/30">
              لید تقاضا
            </Badge>
          </div>
          <h5 className="mt-2 text-sm font-bold text-foreground">لید #LD-4091 (خرید نیاوران)</h5>
          <p className="mt-1 text-xs text-muted-foreground">۳ خوابه نوساز با ۲ پارکینگ سندی</p>
          <div className="mt-3 text-[11px] text-amber-600 font-medium">
            مرحله فعلی: هماهنگی بازدید اولیه
          </div>
        </div>

        {/* Node 3: Property File */}
        <div className="relative rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-right shadow-sm transition-all hover:border-emerald-500/60">
          <div className="flex items-center justify-between">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              <Building2Icon className="size-4" />
            </span>
            <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-500/30">
              فایل ملک مرتبط
            </Badge>
          </div>
          <h5 className="mt-2 text-sm font-bold text-foreground">کد #PR-8902 (گلستان شمالی)</h5>
          <p className="mt-1 text-xs text-muted-foreground">۱۸۵ متر طبقه ۴ · مالک: مهندس افشار</p>
          <div className="mt-3 text-[11px] text-emerald-600 font-medium">
            قیمت: متری ۱۹۰ م (۳۵.۱۵ میلیارد)
          </div>
        </div>

        {/* Node 4: Deal / Room */}
        <div className="relative rounded-xl border border-purple-500/30 bg-purple-500/5 p-4 text-right shadow-sm transition-all hover:border-purple-500/60">
          <div className="flex items-center justify-between">
            <span className="flex size-7 items-center justify-center rounded-lg bg-purple-500/20 text-purple-600 dark:text-purple-400">
              <HandshakeIcon className="size-4" />
            </span>
            <Badge variant="outline" className="text-[10px] text-purple-600 border-purple-500/30">
              اتاق قرارداد
            </Badge>
          </div>
          <h5 className="mt-2 text-sm font-bold text-foreground">پرونده #DL-104 (رزرو نشست)</h5>
          <p className="mt-1 text-xs text-muted-foreground">هدایت مستقیم پس از توافق بازدید</p>
          <div className="mt-3 text-[11px] text-purple-600 font-medium">
            کمیسیون پیش‌بینی: ۳۵۰ میلیون
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 22. Activity Workbench Mockup                                               */
/* -------------------------------------------------------------------------- */
function ActivityWorkbenchMockup() {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 text-right shadow-sm space-y-4">
      {/* Header & Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <KanbanIcon className="size-4 text-rose-500" />
            میزکار روزانه مشاور (Daily Follow-up Workbench)
          </h4>
          <p className="text-xs text-muted-foreground">
            برنامه‌ریزی ستونی بر مبنای سررسید زمانی و تفکیک معوقات از برنامه‌های جاری
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">همه (۶)</Badge>
          <Badge variant="outline" className="text-xs">تماس‌ها (۲)</Badge>
          <Badge variant="outline" className="text-xs">بازدیدها (۲)</Badge>
          <Badge variant="outline" className="text-xs">جلسات (۲)</Badge>
        </div>
      </div>

      {/* 3 Columns */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Column 1: Overdue */}
        <div className="flex flex-col rounded-xl border border-rose-500/30 bg-rose-500/5 p-3 space-y-3">
          <div className="flex items-center justify-between border-b border-rose-500/20 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-rose-500 animate-pulse" />
              <span className="font-bold text-xs text-rose-700 dark:text-rose-400">معوقات (Overdue)</span>
            </div>
            <Badge className="bg-rose-500 text-white text-[10px] px-1.5 py-0.5">۲ مورد</Badge>
          </div>

          {/* Overdue Card 1 */}
          <div className="rounded-lg border border-border/80 bg-card p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-600 border-blue-500/20">
                تماس تلفنی
              </Badge>
              <span className="text-[10px] font-bold text-rose-600">۱ روز گذشته</span>
            </div>
            <h5 className="font-bold text-xs">پیگیری تخفیف ثمن با مهندس بهرامی</h5>
            <p className="text-[11px] text-muted-foreground leading-snug">
              خریدار آماده واریز ۵ میلیارد پیش‌پرداخت است، نیاز به جلب رضایت فروشنده.
            </p>
            <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[10px]">
              <span className="text-muted-foreground">مشتری: بهرامی</span>
              <span className="text-rose-600 font-semibold cursor-pointer hover:underline">تماس فوری ↗</span>
            </div>
          </div>

          {/* Overdue Card 2 */}
          <div className="rounded-lg border border-border/80 bg-card p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="text-[10px] bg-purple-500/10 text-purple-600 border-purple-500/20">
                وظیفه اداری
              </Badge>
              <span className="text-[10px] font-bold text-rose-600">۲ روز گذشته</span>
            </div>
            <h5 className="font-bold text-xs">استعلام سند تک‌برگ ملک فرمانیه</h5>
            <p className="text-[11px] text-muted-foreground leading-snug">
              مراجعه به شهرداری منطقه ۱ جهت بررسی پایان کار.
            </p>
          </div>
        </div>

        {/* Column 2: Today */}
        <div className="flex flex-col rounded-xl border border-blue-500/30 bg-blue-500/5 p-3 space-y-3">
          <div className="flex items-center justify-between border-b border-blue-500/20 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-blue-500" />
              <span className="font-bold text-xs text-blue-700 dark:text-blue-400">برنامه امروز (Today)</span>
            </div>
            <Badge className="bg-blue-600 text-white text-[10px] px-1.5 py-0.5">۲ مورد</Badge>
          </div>

          {/* Today Card 1 */}
          <div className="rounded-lg border-2 border-primary/30 bg-card p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <Badge className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                بازدید ملک
              </Badge>
              <span className="text-xs font-bold text-primary font-mono">۱۶:۳۰</span>
            </div>
            <h5 className="font-bold text-xs">بازدید واحد ۱۸۵ متری گلستان شمالی</h5>
            <p className="text-[11px] text-muted-foreground leading-snug">
              دکتر رادمنش (خریدار) · پیامک تاییدیه ارسال شده و کلید نزد لابی‌من هماهنگ است.
            </p>
            <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[10px]">
              <Badge variant="secondary" className="text-[10px] bg-rose-500/10 text-rose-600">
                اولویت: فوری
              </Badge>
              <span className="rounded bg-primary/10 px-2 py-0.5 font-bold text-primary cursor-pointer hover:bg-primary/20">
                تکمیل و ثبت خروجی
              </span>
            </div>
          </div>

          {/* Today Card 2 */}
          <div className="rounded-lg border border-border/80 bg-card p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <Badge className="text-[10px] bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/20">
                نشست مشترک
              </Badge>
              <span className="text-xs font-bold text-primary font-mono">۱۸:۳۰</span>
            </div>
            <h5 className="font-bold text-xs">نشست سازش خریدار و فروشنده</h5>
            <p className="text-[11px] text-muted-foreground leading-snug">
              حضور طرفین: رادمنش (خریدار) و افشار (فروشنده) در اتاق جلسات ۲ آژانس.
            </p>
            <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[10px]">
              <span className="text-muted-foreground">مدیر قرارداد: مهندس مرادی</span>
              <span className="text-blue-600 font-semibold cursor-pointer hover:underline">جزئیات ↗</span>
            </div>
          </div>
        </div>

        {/* Column 3: Upcoming */}
        <div className="flex flex-col rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-3">
          <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500" />
              <span className="font-bold text-xs text-emerald-700 dark:text-emerald-400">برنامه‌های آتی (Upcoming)</span>
            </div>
            <Badge className="bg-emerald-600 text-white text-[10px] px-1.5 py-0.5">۲ مورد</Badge>
          </div>

          {/* Upcoming Card 1 */}
          <div className="rounded-lg border border-border/80 bg-card p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                بازدید مجدد
              </Badge>
              <span className="text-[10px] font-mono text-muted-foreground">فردا ۱۱:۰۰</span>
            </div>
            <h5 className="font-bold text-xs">بازدید دوم همراه با خانواده خریدار</h5>
            <p className="text-[11px] text-muted-foreground leading-snug">
              واحد ۲۱۰ متری زعفرانیه با مهندس کاظمی.
            </p>
          </div>

          {/* Upcoming Card 2 */}
          <div className="rounded-lg border border-border/80 bg-card p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/20">
                یادآوری قرارداد
              </Badge>
              <span className="text-[10px] font-mono text-muted-foreground">۳ روز آینده</span>
            </div>
            <h5 className="font-bold text-xs">سررسید چک مرحله دوم ثمن مبایعه‌نامه</h5>
            <p className="text-[11px] text-muted-foreground leading-snug">
              تماس با طرفین جهت اطمینان از پاس شدن چک ۱ میلیارد تومانی.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 23. Activity Form Mockup                                                    */
/* -------------------------------------------------------------------------- */
function ActivityFormMockup() {
  return (
    <div className="max-w-xl mx-auto rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-4">
      {/* Dialog Header */}
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="font-bold text-base text-foreground">ثبت فعالیت و قرار جدید</h4>
          <p className="text-xs text-muted-foreground">تعریف نوع، طرفین، زمان‌بندی و هماهنگی پیامکی</p>
        </div>
        <Badge variant="secondary" className="text-xs font-mono">Create Modal</Badge>
      </div>

      {/* Activity Type Switcher */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-foreground">نوع فعالیت</label>
        <div className="grid grid-cols-5 gap-1 rounded-xl bg-muted/40 p-1 border border-border/60 text-center text-xs">
          <div className="py-1.5 rounded-lg text-muted-foreground hover:bg-card">تماس</div>
          <div className="py-1.5 rounded-lg text-muted-foreground hover:bg-card">جلسه</div>
          <div className="py-1.5 rounded-lg bg-primary text-primary-foreground font-bold shadow-sm">بازدید</div>
          <div className="py-1.5 rounded-lg text-muted-foreground hover:bg-card">یادآوری</div>
          <div className="py-1.5 rounded-lg text-muted-foreground hover:bg-card">وظیفه</div>
        </div>
      </div>

      {/* Title & Customer Fields */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">عنوان فعالیت *</label>
          <div className="rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs font-medium">
            بازدید واحد ۱۸۵ متری گلستان شمالی
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">مشتری متقاضی (طرف اول) *</label>
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs">
            <span>دکتر علیرضا رادمنش</span>
            <span className="font-mono text-muted-foreground text-[10px]">۰۹۱۲۳۴۵۶۷۸۹</span>
          </div>
        </div>
      </div>

      {/* Property Selector with Smart Owner */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">فایل ملک مرتبط (اختیاری)</label>
        <div className="rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs flex items-center justify-between">
          <span className="truncate">کد #PR-8902 · نیاوران، گلستان شمالی (۱۸۵ متر ۳ خواب)</span>
          <Badge variant="outline" className="text-[10px] font-mono text-emerald-600 border-emerald-500/30">
            ۳۵.۱ میلیارد
          </Badge>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-primary/5 p-2 text-xs text-primary">
          <span>مالک فایل: <strong>مهندس فریبرز افشار</strong> (۰۹۱۸۸۸۸۴۳۲۱)</span>
          <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-bold cursor-pointer hover:bg-primary/20">
            + دعوت مالک به نشست
          </span>
        </div>
      </div>

      {/* Quick Template Chips */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-muted-foreground">قالب‌های سریع متن گزارش:</label>
          <span className="text-[10px] text-primary cursor-pointer hover:underline">درج با یک کلیک</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-md border border-border/80 bg-muted/30 px-2 py-1 text-[11px] hover:bg-muted cursor-pointer">
            + عدم پاسخگویی
          </span>
          <span className="rounded-md border border-border/80 bg-muted/30 px-2 py-1 text-[11px] hover:bg-muted cursor-pointer">
            + درخواست تخفیف ۵٪
          </span>
          <span className="rounded-md border border-primary/40 bg-primary/5 text-primary px-2 py-1 text-[11px] font-medium hover:bg-primary/10 cursor-pointer">
            + موافقت با بازدید عصر
          </span>
          <span className="rounded-md border border-border/80 bg-muted/30 px-2 py-1 text-[11px] hover:bg-muted cursor-pointer">
            + هماهنگی جلسه حضوری
          </span>
        </div>
      </div>

      {/* Date & Priority */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">تاریخ و ساعت موعد *</label>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs">
            <CalendarIcon className="size-4 text-primary" />
            <span className="font-mono">۱۴۰۴/۰۶/۲۹ ساعت ۱۷:۳۰</span>
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">اولویت</label>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-muted/20 p-1 text-center text-xs">
            <span className="py-1 rounded text-muted-foreground">عادی</span>
            <span className="py-1 rounded text-muted-foreground">بالا</span>
            <span className="py-1 rounded bg-rose-500 text-white font-bold shadow-xs">فوری</span>
          </div>
        </div>
      </div>

      {/* SMS Toggle Banner */}
      <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/5 p-3 text-xs">
        <div className="flex items-center gap-2">
          <MessageSquareIcon className="size-4 text-rose-500" />
          <span className="font-medium text-foreground">
            ارسال خودکار پیامک هماهنگی و یادآوری ۱ ساعت قبل
          </span>
        </div>
        <Badge className="bg-emerald-600 text-white text-[10px]">فعال (۲ پیامک)</Badge>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 24. Activity Dual Party Mockup                                              */
/* -------------------------------------------------------------------------- */
function ActivityDualPartyMockup() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-4">
      {/* Banner */}
      <div className="rounded-xl border border-purple-500/40 bg-gradient-to-r from-purple-500/10 via-rose-500/5 to-purple-500/10 p-3.5 text-center">
        <Badge className="bg-purple-600 text-white text-xs mb-1">ویژگی انحصاری Dual-Party</Badge>
        <h4 className="font-bold text-sm text-foreground">
          نشست هم‌زمان خریدار و فروشنده در یک رکورد پیگیری واحد
        </h4>
        <p className="text-xs text-muted-foreground mt-0.5">
          جلوگیری از ایجاد پیگیری‌های تکراری و ثبت خودکار در سابقه هر دو پرونده مشتری
        </p>
      </div>

      {/* Two Side-by-Side Attendee Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Buyer Card */}
        <div className="rounded-xl border-2 border-blue-500/40 bg-blue-500/5 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <Badge className="bg-blue-600 text-white text-xs">طرف اول (متقاضی)</Badge>
            <span className="text-xs font-bold text-blue-700 dark:text-blue-300">نقش: خریدار</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-blue-500 text-white font-bold shadow-sm">
              <UserIcon className="size-6" />
            </span>
            <div>
              <h5 className="font-bold text-sm text-foreground">دکتر علیرضا رادمنش</h5>
              <p className="text-xs font-mono text-muted-foreground" dir="ltr">0912 345 6789</p>
            </div>
          </div>
          <div className="rounded-lg bg-card/80 p-2.5 text-xs space-y-1 border border-border/60">
            <div className="flex justify-between text-muted-foreground">
              <span>بودجه آماده:</span>
              <strong className="text-foreground">۳۵ میلیارد تومان</strong>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>وضعیت هماهنگی:</span>
              <strong className="text-emerald-600">تایید حضور ساعت ۱۸:۳۰</strong>
            </div>
          </div>
        </div>

        {/* Seller Card */}
        <div className="rounded-xl border-2 border-emerald-500/40 bg-emerald-500/5 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <Badge className="bg-emerald-600 text-white text-xs">طرف دوم (مالک فایل)</Badge>
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">نقش: فروشنده (SELLER)</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-emerald-600 text-white font-bold shadow-sm">
              <UserCheckIcon className="size-6" />
            </span>
            <div>
              <h5 className="font-bold text-sm text-foreground">مهندس فریبرز افشار</h5>
              <p className="text-xs font-mono text-muted-foreground" dir="ltr">0918 888 4321</p>
            </div>
          </div>
          <div className="rounded-lg bg-card/80 p-2.5 text-xs space-y-1 border border-border/60">
            <div className="flex justify-between text-muted-foreground">
              <span>ملک مورد مذاکره:</span>
              <strong className="text-foreground">واحد ۱۸۵ متری گلستان شمالی</strong>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>وضعیت اسناد:</span>
              <strong className="text-emerald-600">سند تک‌برگ آماده انتقال</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Joint Meeting Meta */}
      <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MapPinIcon className="size-4 text-primary" />
          <span>محل برگزاری: <strong>دفتر مرکزی آژانس — اتاق جلسات شماره ۲ (VIP)</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <ClockIcon className="size-4 text-primary" />
          <span>موعد: <strong>پنج‌شنبه ۲۹ شهریور ساعت ۱۸:۳۰</strong></span>
        </div>
        <Badge variant="outline" className="text-primary border-primary/40 text-[11px]">
          ✓ درج خودکار در تایم‌لاین هر دو مشتری
        </Badge>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 25. Activity Complete Mockup                                                */
/* -------------------------------------------------------------------------- */
function ActivityCompleteMockup() {
  return (
    <div className="max-w-xl mx-auto rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-4">
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-600">
            <CheckCircle2Icon className="size-5" />
          </span>
          <div>
            <h4 className="font-bold text-sm text-foreground">تکمیل فعالیت و ثبت خروجی پیگیری</h4>
            <p className="text-xs text-muted-foreground">
              بازدید واحد ۱۸۵ متری گلستان شمالی · دکتر رادمنش
            </p>
          </div>
        </div>
        <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-600 border-emerald-500/30">
          Completion Dialog
        </Badge>
      </div>

      {/* Completion Notes */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-foreground">یادداشت خروجی و دستاورد جلسه</label>
        <div className="rounded-xl border border-border bg-muted/20 p-3 text-xs leading-relaxed text-foreground">
          مشتری نقشه و نور سالن را کاملاً پسندید. سر قیمت متری ۱۹۰ با فروشنده اختلاف جزئی دارد (فروشنده متری ۲۰۰ می‌خواهد). پیشنهاد نشست حضوری داده شد و هر دو طرف برای ۵‌شنبه موافقت کردند.
        </div>
      </div>

      {/* Lead Progression Switch */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUpIcon className="size-4 text-amber-600" />
            <span className="font-bold text-xs text-foreground">ارتقای مستقیم وضعیت لید تقاضا</span>
          </div>
          <Badge className="bg-amber-600 text-white text-[10px]">اتصال به قیف فروش</Badge>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-card p-2 text-xs border border-border/80">
          <span className="text-muted-foreground">وضعیت قبلی: هماهنگی بازدید</span>
          <ArrowLeftIcon className="size-3.5 text-muted-foreground" />
          <span className="font-bold text-emerald-600">وضعیت جدید: مذاکره فعال (NEGOTIATION)</span>
        </div>
      </div>

      {/* Next Followup Action Checkbox */}
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckIcon className="size-4 text-primary" />
            <span className="font-bold text-xs text-foreground">ایجاد بلافاصله فعالیت پیگیری بعدی</span>
          </div>
          <span className="text-[10px] text-primary font-bold">زنجیره پیگیری فعال</span>
        </div>
        <p className="text-xs text-muted-foreground">
          فعالیت بعدی: «نشست سازش خریدار و فروشنده در دفتر» برای پنج‌شنبه ساعت ۱۸:۳۰ به صورت خودکار با اطلاعات این مشتری باز خواهد شد.
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t">
        <span className="rounded-lg border px-3 py-1.5 text-xs text-muted-foreground cursor-pointer hover:bg-muted">
          انصراف
        </span>
        <span className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs cursor-pointer hover:bg-emerald-700">
          ثبت خروجی و ارتقای لید
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 26. Activity SMS Flow Mockup                                                */
/* -------------------------------------------------------------------------- */
function ActivitySmsFlowMockup() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-4">
      {/* Title */}
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <MessageSquareIcon className="size-4 text-rose-500" />
            موتور هماهنگی پیامکی دو مرحله‌ای (SMS Coordination Engine)
          </h4>
          <p className="text-xs text-muted-foreground">
            پیش‌نمایش، برآورد هزینه، ارسال آنی تاییدیه و صف‌بندی یادآوری خودکار ۱ ساعت قبل
          </p>
        </div>
        <Badge className="bg-rose-500/10 text-rose-600 border-rose-500/20 text-xs">
          Dual-Party SMS
        </Badge>
      </div>

      {/* 3 Phases Stepper */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Phase 1: Preview & Cost */}
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="text-[10px] text-blue-600 border-blue-500/30">
              مرحله ۱: پیش‌نمایش
            </Badge>
            <span className="text-[10px] font-mono text-muted-foreground">Preview</span>
          </div>
          <h5 className="font-bold text-xs">برآورد هزینه و تایید مشاور</h5>
          <div className="space-y-1 text-[11px] text-muted-foreground">
            <div className="flex justify-between"><span>تعداد پیامک:</span><strong>۲ گیرنده</strong></div>
            <div className="flex justify-between"><span>تعداد پارت:</span><strong>۳ پارت فارسی</strong></div>
            <div className="flex justify-between"><span>هزینه کل:</span><strong className="text-blue-600">۲,۸۵۰ ریال</strong></div>
          </div>
        </div>

        {/* Phase 2: Immediate Confirm */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-500/30">
              مرحله ۲: ارسال آنی
            </Badge>
            <span className="text-[10px] font-mono text-muted-foreground">Instant</span>
          </div>
          <h5 className="font-bold text-xs">تاییدیه رسمی زمان نشست</h5>
          <div className="space-y-1 text-[11px] text-muted-foreground">
            <div className="flex justify-between"><span>ارسال به خریدار:</span><strong className="text-emerald-600">✓ تحویل شد</strong></div>
            <div className="flex justify-between"><span>ارسال به فروشنده:</span><strong className="text-emerald-600">✓ تحویل شد</strong></div>
            <div className="flex justify-between"><span>کپی مشاور:</span><strong className="text-muted-foreground">پیامک اعلان</strong></div>
          </div>
        </div>

        {/* Phase 3: 1-Hour Reminder */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-500/30">
              مرحله ۳: یادآوری
            </Badge>
            <span className="text-[10px] font-mono text-muted-foreground">Auto Cron</span>
          </div>
          <h5 className="font-bold text-xs">هشدار ۱ ساعت پیش از موعد</h5>
          <div className="space-y-1 text-[11px] text-muted-foreground">
            <div className="flex justify-between"><span>زمان اجرا:</span><strong>ساعت ۱۷:۳۰</strong></div>
            <div className="flex justify-between"><span>محتوا:</span><strong>آدرس دقیق + لوکیشن</strong></div>
            <div className="flex justify-between"><span>وضعیت:</span><strong className="text-amber-600">در صف انتظار</strong></div>
          </div>
        </div>
      </div>

      {/* SMS Body Mockup Bubbles */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
        {/* Buyer SMS */}
        <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-blue-600">
            <span>پیامک ارسالی به خریدار (دکتر رادمنش):</span>
            <span className="text-[10px] font-mono text-muted-foreground">SMS 1</span>
          </div>
          <p className="rounded-lg bg-card p-2.5 text-[11px] leading-relaxed text-foreground border border-border/60">
            «جناب آقای دکتر علیرضا رادمنش، قرار بازدید فایل گلستان شمالی در تاریخ پنج‌شنبه ۲۹ شهریور ساعت ۱۷:۳۰ تنظیم گردید. آدرس: نیاوران، خ گلستان شمالی، پلاک ۱۲. مشاور: مهندس حسینی (املاک نگین).»
          </p>
        </div>

        {/* Seller SMS */}
        <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-600">
            <span>پیامک ارسالی به فروشنده (مهندس افشار):</span>
            <span className="text-[10px] font-mono text-muted-foreground">SMS 2</span>
          </div>
          <p className="rounded-lg bg-card p-2.5 text-[11px] leading-relaxed text-foreground border border-border/60">
            «جناب آقای مهندس فریبرز افشار، هماهنگی بازدید واحد شما در تاریخ پنج‌شنبه ۲۹ شهریور ساعت ۱۷:۳۰ با متقاضی محترم تنظیم گردید. با تشکر، مشاور حسینی (املاک نگین).»
          </p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 27. Activity SA Conflict Mockup                                             */
/* -------------------------------------------------------------------------- */
function ActivitySaConflictMockup() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <CalendarDaysIcon className="size-4 text-amber-500" />
            تشخیص هوشمند تداخل تقویم و ساعات خالی (Smart Slots)
          </h4>
          <p className="text-xs text-muted-foreground">
            پیشگیری از هم‌پوشانی جلسات، محاسبه ترافیک شهری و دعوت مدیر معاملات به نشست
          </p>
        </div>
        <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20 text-xs">
          Conflict Guard
        </Badge>
      </div>

      {/* Warning Banner */}
      <div className="rounded-xl border-2 border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2">
        <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-xs">
          <AlertTriangleIcon className="size-4" />
          <span>هشدار هم‌پوشانی زمانی با بازدید قبلی!</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          شما در ساعت <strong>۱۷:۱۵</strong> بازدید دیگری در خیابان اعجازی (زعفرانیه) دارید. با در نظر گرفتن مدت زمان بازدید قبلی (۴۵ دقیقه) و ترافیک عصرگاهی به سمت نیاوران (حداقل ۳۰ دقیقه)، امکان حضور به موقع در ساعت ۱۷:۳۰ وجود ندارد.
        </p>
      </div>

      {/* Smart Suggested Slots */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground">ساعات خالی پیشنهادی سیستم (Smart Free Slots):</span>
          <span className="text-[10px] text-primary">بدون تداخل با سایر برنامه‌ها</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-xl border-2 border-emerald-500/50 bg-emerald-500/10 p-2.5 text-center cursor-pointer transition-all hover:bg-emerald-500/20">
            <Badge className="bg-emerald-600 text-white text-[10px] mb-1">بهترین زمان</Badge>
            <div className="font-bold text-xs text-foreground font-mono">ساعت ۱۸:۳۰ الی ۱۹:۳۰</div>
            <span className="text-[10px] text-muted-foreground">بافر ترافیک کافی (۴۵ دقیقه)</span>
          </div>

          <div className="rounded-xl border border-border bg-muted/20 p-2.5 text-center cursor-pointer transition-all hover:bg-muted/40">
            <div className="font-bold text-xs text-foreground font-mono mt-4">ساعت ۱۹:۴۵ الی ۲۰:۴۵</div>
            <span className="text-[10px] text-muted-foreground">مناسب نشست شبانه</span>
          </div>

          <div className="rounded-xl border border-border bg-muted/20 p-2.5 text-center cursor-pointer transition-all hover:bg-muted/40">
            <div className="font-bold text-xs text-foreground font-mono mt-4">فردا ساعت ۱۱:۰۰ الی ۱۲:۰۰</div>
            <span className="text-[10px] text-muted-foreground">نور طبیعی عالی برای بازدید</span>
          </div>
        </div>
      </div>

      {/* Manager Presence Feature */}
      <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-purple-600 text-white">
            <ShieldCheckIcon className="size-4" />
          </span>
          <div>
            <strong className="text-foreground">حضور مدیر معاملات (سرپرست رنج) در جلسه</strong>
            <p className="text-muted-foreground text-[11px]">
              رزرو خودکار اتاق جلسات VIP شماره ۱ و ارسال پیامک دعوت رسمی به مهندس مرادی
            </p>
          </div>
        </div>
        <Badge className="bg-purple-600 text-white text-xs">
          ✓ هماهنگی فعال
        </Badge>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 28. Activity Lead vs Deal Comparative Matrix                                */
/* -------------------------------------------------------------------------- */
function ActivityLeadDealMockup() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <TrendingUpIcon className="size-4 text-primary" />
            ماتریس تفکیک راهبردی: لید مرتبط (قبل از قرارداد) در برابر معامله مرتبط (بعد از قرارداد)
          </h4>
          <p className="text-xs text-muted-foreground">
            هدایت تقاضا در قیف فروش در برابر پیگیری تعهدات مالی و حقوقی اتاق قرارداد
          </p>
        </div>
        <Badge variant="outline" className="text-xs font-mono">
          Lead vs Deal Matrix
        </Badge>
      </div>

      {/* Two Comparative Columns */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Lead Column (Amber) */}
        <div className="rounded-xl border-2 border-amber-500/30 bg-amber-500/[0.03] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-600 font-bold">
                🎯
              </span>
              <div>
                <h5 className="font-bold text-xs text-foreground">لید مرتبط (Linked Lead)</h5>
                <span className="text-[10px] text-muted-foreground">فاز قبل از قرارداد (Pre-Deal Funnel)</span>
              </div>
            </div>
            <Badge className="bg-amber-500 text-white text-[10px]">هدایت تقاضا</Badge>
          </div>

          <div className="space-y-2 text-xs">
            <div className="rounded-lg bg-card p-2.5 border border-border/60 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold">ماهیت در سیستم:</span>
              <p className="font-medium text-foreground">تقاضای مشخص متقاضی خرید یا اجاره در بازار</p>
            </div>

            <div className="rounded-lg bg-card p-2.5 border border-border/60 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold">نمونه فعالیت متصل:</span>
              <p className="font-medium text-foreground">بازدید واحد ۱۸۵ متری نیاوران با دکتر رادمنش (لید #LD-4091)</p>
            </div>

            <div className="rounded-lg bg-card p-2.5 border border-border/60 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold">اثر سیستمی تکمیل پیگیری:</span>
              <p className="font-medium text-emerald-600 dark:text-emerald-400">
                ارتقای مرحله لید در قیف فروش (از هماهنگی به مذاکره فعال)
              </p>
            </div>

            <div className="rounded-lg bg-card p-2.5 border border-border/60 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold">هدف نهایی پیگیری:</span>
              <p className="font-medium text-foreground">توافق قیمت و جلب رضایت طرفین جهت نشست</p>
            </div>
          </div>
        </div>

        {/* Deal Column (Purple/Indigo) */}
        <div className="rounded-xl border-2 border-purple-500/30 bg-purple-500/[0.03] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-purple-500/20 text-purple-600 font-bold">
                🤝
              </span>
              <div>
                <h5 className="font-bold text-xs text-foreground">معامله مرتبط (Linked Deal)</h5>
                <span className="text-[10px] text-muted-foreground">فاز بعد از قرارداد (Post-Deal Execution)</span>
              </div>
            </div>
            <Badge className="bg-purple-600 text-white text-[10px]">تعهدات قرارداد</Badge>
          </div>

          <div className="space-y-2 text-xs">
            <div className="rounded-lg bg-card p-2.5 border border-border/60 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold">ماهیت در سیستم:</span>
              <p className="font-medium text-foreground">پرونده رسمی مبایعه‌نامه، اجاره‌نامه یا پیش‌فروش</p>
            </div>

            <div className="rounded-lg bg-card p-2.5 border border-border/60 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold">نمونه فعالیت متصل:</span>
              <p className="font-medium text-foreground">یادآوری وصول چک ثمن و هماهنگی انتقال سند محضر (پرونده #DL-104)</p>
            </div>

            <div className="rounded-lg bg-card p-2.5 border border-border/60 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold">اثر سیستمی تکمیل پیگیری:</span>
              <p className="font-medium text-purple-600 dark:text-purple-400">
                ثبت وصولی در جدول تسویه‌حساب و بایگانی در سابقه قرارداد
              </p>
            </div>

            <div className="rounded-lg bg-card p-2.5 border border-border/60 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold">هدف نهایی پیگیری:</span>
              <p className="font-medium text-foreground">پاس شدن چک‌ها، انتقال سند و تحویل کلید واحد</p>
            </div>
          </div>
        </div>
      </div>

      {/* Golden Rule Footer */}
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs flex items-center gap-2.5">
        <span className="text-base">💡</span>
        <div className="leading-relaxed">
          <strong className="text-foreground">قانون طلایی تفکیک برای مشاوران: </strong>
          <span className="text-muted-foreground">
            تا زمانی که متقاضی در حال دیدن فایل‌ها و چانه‌زنی است، فعالیت‌ها را به <strong>«لید مرتبط»</strong> وصل کنید تا قیف تقاضا حرکت کند؛ اما از لحظه‌ای که مبایعه‌نامه تنظیم شد و پرونده معامله تشکیل گردید، فعالیت‌ها را به <strong>«معامله مرتبط»</strong> وصل نمایید تا تعهدات مالی و محضر پیگیری شوند.
          </span>
        </div>
      </div>
    </div>
  );
}


