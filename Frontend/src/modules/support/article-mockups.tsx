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
  BellIcon,
  BellOffIcon,
  BellRingIcon,
  BriefcaseIcon,
  Building2Icon,
  CalculatorIcon,
  CalendarDaysIcon,
  CalendarIcon,
  CheckCheckIcon,
  CheckCircle2Icon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CoinsIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  FileSpreadsheetIcon,
  FilterIcon,
  FolderSearchIcon,
  HandshakeIcon,
  HomeIcon,
  InboxIcon,
  KanbanIcon,
  LaptopIcon,
  LockIcon,
  MapPinIcon,
  MessageSquareIcon,
  MoonIcon,
  PencilIcon,
  PhoneCallIcon,
  PrinterIcon,
  RadioIcon,
  RotateCcwIcon,
  SearchIcon,
  SendIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SlidersIcon,
  SmartphoneIcon,
  SparklesIcon,
  SunIcon,
  Trash2Icon,
  TrendingUpIcon,
  UserCheckIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
  Volume2Icon,
  VolumeXIcon,
  ZapIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { toPersianDigits } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  ActivityOutcome,
  ActivityStatus,
  ActivityType,
  CustomerRole,
  UserRole,
  type Activity,
  type Customer,
  type User,
} from "@/types";
import { ActivityCard } from "@/modules/followups/activity-card";
import { ActivityForm } from "@/modules/followups/activity-form";
import { CompleteActivityDialog } from "@/modules/followups/complete-activity-dialog";
import { SmsConfirmDialog } from "@/modules/followups/sms-confirm-dialog";
import { SaConflictDialog } from "@/modules/followups/sa-conflict-dialog";
import { PreCallBriefingDialog } from "@/modules/followups/pre-call-briefing-dialog";
import { useAgency } from "@/components/agency-provider";
import { resolveAgencyPlaceholders } from "@/lib/agency-placeholders";
import { CalendarView } from "@/modules/followups/calendar-view";
import { DayDetailPanel } from "@/modules/followups/day-detail-panel";
import { isSameDay } from "@/modules/followups/date-utils";
import { CustomerForm } from "@/modules/customers/customer-form";
import { LeadForm } from "@/modules/leads/lead-form";
import type {
  AIPrioritizedActivityItem,
  AIPreCallBriefingResponse,
  SAAvailabilityResponse,
} from "@/services/activity-service";
import type { SmsPreviewResponse } from "@/services/sms-service";

/* -------------------------------------------------------------------------- */
/* Shared Mock Data for Live Preview Components                              */
/* -------------------------------------------------------------------------- */
const MOCK_CUSTOMERS: Customer[] = [
  {
    id: "cust-1",
    name: "دکتر علیرضا رادمنش",
    mobile: "09123456789",
    phone: "09123456789",
    email: "radmanesh@example.com",
    nationalCode: "0012345678",
    roles: [CustomerRole.BUYER],
    notes: "خریدار نقد نیاوران",
    assignedConsultantId: "user-1",
    tags: ["VIP", "خریدار نقد"],
    isActive: true,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-05T12:00:00Z",
  },
  {
    id: "cust-2",
    name: "مهندس فریبرز افشار",
    mobile: "09188884321",
    phone: "09188884321",
    email: "afshar@example.com",
    nationalCode: "0087654321",
    roles: [CustomerRole.SELLER],
    notes: "فروشنده واحد گلستان شمالی",
    assignedConsultantId: "user-1",
    tags: ["فروشنده", "سند تک‌برگ"],
    isActive: true,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-05T12:00:00Z",
  },
  {
    id: "cust-3",
    name: "حاج محمود بهرامی",
    mobile: "09121112233",
    phone: "09121112233",
    email: "bahrami@example.com",
    nationalCode: "0055443322",
    roles: [CustomerRole.BUYER],
    notes: "متقاضی سرمایه‌گذاری فرمانیه",
    assignedConsultantId: "user-1",
    tags: ["سرمایه‌گذار"],
    isActive: true,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-05T12:00:00Z",
  },
];

const MOCK_CONSULTANTS: User[] = [
  {
    id: "user-1",
    name: "مهندس سهراب حسینی",
    email: "hosseini@amlak.ir",
    phone: "09129998877",
    role: UserRole.CONSULTANT,
    avatar: "",
    department: "فروش",
    isActive: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "user-2",
    name: "مهندس علیرضا مرادی (مدیر قرارداد)",
    email: "moradi@amlak.ir",
    phone: "09128887766",
    role: UserRole.SUPER_ADMIN,
    avatar: "",
    department: "مدیریت قراردادها",
    isActive: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
];

const MOCK_OVERDUE_ACT_1: Activity = {
  id: "act-overdue-1",
  customerId: "cust-3",
  consultantId: "user-1",
  type: ActivityType.CALL,
  title: "پیگیری تخفیف ثمن و نهایی‌سازی شرایط پرداخت",
  description: "خریدار آماده واریز ۵ میلیارد پیش‌پرداخت است، نیاز به جلب رضایت فروشنده سر متری ۱۹۵.",
  status: ActivityStatus.PENDING,
  scheduledAt: new Date(Date.now() - 86400000).toISOString(),
  completedAt: null,
  createdAt: new Date(Date.now() - 172800000).toISOString(),
};

const MOCK_OVERDUE_ACT_2: Activity = {
  id: "act-overdue-2",
  customerId: "cust-2",
  consultantId: "user-1",
  type: ActivityType.NOTE,
  title: "استعلام سند تک‌برگ و پایان‌کار ملک فرمانیه",
  description: "مراجعه به شهرداری منطقه ۱ جهت بررسی پایان کار و استعلام ثبتی.",
  status: ActivityStatus.PENDING,
  scheduledAt: new Date(Date.now() - 172800000).toISOString(),
  completedAt: null,
  createdAt: new Date(Date.now() - 259200000).toISOString(),
};

const MOCK_TODAY_ACT_1: Activity = {
  id: "act-today-1",
  customerId: "cust-1",
  consultantId: "user-1",
  type: ActivityType.VISIT,
  title: "بازدید واحد ۱۸۵ متری گلستان شمالی",
  description: "دکتر رادمنش (خریدار) · پیامک تاییدیه ارسال شده و کلید نزد لابی‌من هماهنگ است.",
  status: ActivityStatus.PENDING,
  scheduledAt: new Date(Date.now() + 3600000).toISOString(),
  completedAt: null,
  createdAt: new Date().toISOString(),
};

const MOCK_TODAY_ACT_2: Activity = {
  id: "act-today-2",
  customerId: "cust-1",
  secondaryCustomerId: "cust-2",
  secondPartyRole: "SELLER",
  consultantId: "user-2",
  type: ActivityType.MEETING,
  title: "نشست سازش خریدار و فروشنده (واحد گلستان شمالی)",
  description: "حضور طرفین: دکتر رادمنش (خریدار) و مهندس افشار (فروشنده) در اتاق جلسات ۲ آژانس.",
  status: ActivityStatus.PENDING,
  scheduledAt: new Date(Date.now() + 10800000).toISOString(),
  completedAt: null,
  createdAt: new Date().toISOString(),
};

const MOCK_UPCOMING_ACT_1: Activity = {
  id: "act-upcoming-1",
  customerId: "cust-3",
  consultantId: "user-1",
  type: ActivityType.VISIT,
  title: "بازدید دوم همراه با خانواده خریدار",
  description: "واحد ۲۱۰ متری زعفرانیه همراه با همسر متقاضی.",
  status: ActivityStatus.PENDING,
  scheduledAt: new Date(Date.now() + 86400000).toISOString(),
  completedAt: null,
  createdAt: new Date().toISOString(),
};

const MOCK_UPCOMING_ACT_2: Activity = {
  id: "act-upcoming-2",
  customerId: "cust-1",
  consultantId: "user-1",
  type: ActivityType.REMINDER,
  title: "یادآوری سررسید چک اول ثمن معامله",
  description: "پیگیری پاس شدن چک ۲ میلیارد تومانی روز انتقال در دفترخانه.",
  status: ActivityStatus.PENDING,
  scheduledAt: new Date(Date.now() + 259200000).toISOString(),
  completedAt: null,
  createdAt: new Date().toISOString(),
};

const MOCK_NEXT_WEEK_ACT_1: Activity = {
  id: "act-next-week-1",
  customerId: "cust-1",
  consultantId: "user-1",
  type: ActivityType.VISIT,
  title: "بازدید پنت‌هاوس ۲۵۰ متری فرمانیه",
  description: "هماهنگی با سازنده پروژه جهت بازدید اختصاصی دکتر رادمنش.",
  status: ActivityStatus.PENDING,
  scheduledAt: new Date(Date.now() + 518400000).toISOString(),
  completedAt: null,
  createdAt: new Date().toISOString(),
};

const MOCK_NEXT_WEEK_ACT_2: Activity = {
  id: "act-next-week-2",
  customerId: "cust-2",
  consultantId: "user-2",
  type: ActivityType.MEETING,
  title: "جلسه تحویل کلید و مبایعه‌نامه نهایی",
  description: "دفتر مدیریت آژانس با حضور مدیر ارشد قرارداد.",
  status: ActivityStatus.PENDING,
  scheduledAt: new Date(Date.now() + 691200000).toISOString(),
  completedAt: null,
  createdAt: new Date().toISOString(),
};

const MOCK_AI_PRIORITY_1: AIPrioritizedActivityItem = {
  activityId: "act-overdue-1",
  priority: "HIGH",
  score: 92,
  reason: "خریدار نقدینگی آماده دارد و احتمال انصراف با تاخیر پیگیری بالاست",
  suggestedAction: "تماس فوری برای دریافت پیشنهاد نهایی تخفیف",
  suggestedTimeSlot: "امروز ۱۱:۰۰",
  suggestedScheduledAt: new Date(Date.now() + 3600000).toISOString(),
};

const MOCK_AI_PRIORITY_2: AIPrioritizedActivityItem = {
  activityId: "act-today-1",
  priority: "CRITICAL",
  score: 97,
  reason: "خریدار کاملاً آماده قرارداد و فایل دارای ۹۵٪ تطابق تقاضا است",
  suggestedAction: "معرفی فایل جدید منطبق و هماهنگی کلید با لابی‌من",
  suggestedTimeSlot: "امروز ۱۶:۳۰",
  suggestedScheduledAt: new Date(Date.now() + 7200000).toISOString(),
};

const MOCK_SMS_PREVIEW: SmsPreviewResponse = {
  enabled: true,
  mobile: "09123456789",
  recipientName: "دکتر علیرضا رادمنش",
  secondPartyMobile: "09188884321",
  secondPartyName: "مهندس فریبرز افشار",
  secondPartyRole: "SELLER",
  willSendSecondParty: true,
  consultantMobile: "09129998877",
  consultantName: "مهندس حسینی",
  willSendConsultant: true,
  willSendSuperAdmins: true,
  staffRecipients: [
    { role: "consultant", name: "مهندس حسینی", mobile: "09129998877", willSend: true },
    { role: "super_admin", name: "مهندس مرادی (مدیر قرارداد)", mobile: "09128887766", willSend: true },
  ],
  templateId: 100123,
  staffTemplateId: 233799,
  params: {
    ACTIVITY_TYPE: "بازدید",
    NAME: "دکتر علیرضا رادمنش",
    DATE: "۱۴۰۴/۰۶/۲۹",
    TIME: "۱۷:۳۰",
    CUSTOMER_NAME: "دکتر رادمنش",
  },
  bodyPreview: `دکتر علیرضا رادمنش عزیز،
یادآوری می‌کنیم که بازدید شما در تاریخ ۱۴۰۴/۰۶/۲۹ ساعت ۱۷:۳۰ برگزار خواهد شد.
حضور شما برای ما ارزشمند است. مشتاق دیداریم!

با تشکر
{{agencyName}}`,
  secondPartyBodyPreview: `مهندس فریبرز افشار عزیز،
یادآوری می‌کنیم که بازدید واحد شما در تاریخ ۱۴۰۴/۰۶/۲۹ ساعت ۱۷:۳۰ با متقاضی محترم تنظیم گردید.

با تشکر
{{agencyName}}`,
  staffBodyPreview: `مهندس حسینی عزیز،
یادآوری می‌کنیم که بازدید شما با دکتر علیرضا رادمنش در تاریخ ۱۴۰۴/۰۶/۲۹ ساعت ۱۷:۳۰ برگزار خواهد شد.
طرف جلسه: دکتر علیرضا رادمنش

با تشکر
{{agencyName}}`,
  appointmentAt: new Date(Date.now() + 86400000).toISOString(),
  reminderAt: new Date(Date.now() + 82800000).toISOString(),
  willSendConfirm: true,
  willSendReminder: true,
  reminderSkippedNear: false,
  estimatedCostHint: "۲ گیرنده مشتری + ۲ کادر اداری (جمعاً ۴ پیامک) · هزینه کل: ۳,۸۰۰ ریال",
};

const MOCK_SA_AVAILABILITY: SAAvailabilityResponse = {
  available: false,
  conflict: true,
  proposedStart: new Date(Date.now() + 3600000).toISOString(),
  proposedEnd: new Date(Date.now() + 7200000).toISOString(),
  durationMin: 60,
  message: "تداخل زمانی با نشست تحویل مبایعه‌نامه واحد اقدسیه",
  busy: [
    {
      activityId: "conf-1",
      title: "جلسه تحویل مبایعه‌نامه واحد اقدسیه",
      scheduledAt: new Date(Date.now() + 3600000).toISOString(),
      endsAt: new Date(Date.now() + 7200000).toISOString(),
      customerId: "cust-1",
      consultantId: "user-2",
    },
  ],
  freeSlots: [
    {
      start: new Date(Date.now() + 10800000).toISOString(),
      end: new Date(Date.now() + 14400000).toISOString(),
      label: "امروز ۱۷:۰۰ - ۱۸:۰۰ (اتاق جلسات ۲)",
    },
    {
      start: new Date(Date.now() + 18000000).toISOString(),
      end: new Date(Date.now() + 21600000).toISOString(),
      label: "امروز ۱۹:۰۰ - ۲۰:۰۰ (اتاق جلسات VIP)",
    },
  ],
  days: [
    {
      date: new Date().toISOString().split("T")[0],
      segments: [
        {
          start: new Date(Date.now() + 3600000).toISOString(),
          end: new Date(Date.now() + 7200000).toISOString(),
          kind: "busy",
          activityId: "conf-1",
          title: "جلسه تحویل مبایعه‌نامه واحد اقدسیه",
          customerId: "cust-1",
          consultantId: "user-2",
        },
        {
          start: new Date(Date.now() + 10800000).toISOString(),
          end: new Date(Date.now() + 14400000).toISOString(),
          kind: "free",
        },
        {
          start: new Date(Date.now() + 18000000).toISOString(),
          end: new Date(Date.now() + 21600000).toISOString(),
          kind: "free",
        },
      ],
    },
  ],
};

const MOCK_PRE_CALL_BRIEFING: AIPreCallBriefingResponse = {
  threeLineSummary: [
    "بودجه و شرایط مالی: خریدار واقعی و آماده؛ نقدینگی ۳۵ میلیارد تومان بدون نیاز به دریافت وام یا فروش ملک قبلی.",
    "روان‌شناسی و حساسیت‌ها: پزشک جراح، بسیار وقت‌شناس و حساس به شلوغی معبر؛ روی پلان تفکیکی و نور مستقیم جنوب اصرار دارد.",
    "اقدام کلیدی این تماس: معرفی واحد نوساز ۱۸۵ متری گلستان شمالی (فایل جدید کد ۴۱۰۲) و دعوت به بازدید حضوری عصر امروز ساعت ۱۸.",
  ],
  keyTalkingPoints: [
    "تاکید بر سند تک‌برگ و سازنده بنام منطقه ۱",
    "توضیح لابی مجلل، ۲ پارکینگ سندی باکس و لابی‌من ۲۴ ساعته",
    "اعلام آمادگی فروشنده برای تخفیف جزئی پای نشست در صورت پرداخت نقدی",
  ],
  matchedProperties: [
    {
      propertyId: "prop-4102",
      code: "PR-4102",
      title: "آپارتمان ۱۸۵ متری گلستان شمالی",
      dealType: "SALE",
      price: 34500000000,
      mortgage: 0,
      rent: 0,
      district: "نیاوران",
      city: "تهران",
      rooms: 3,
      area: 185,
      score: 95,
      reasons: ["تطابق کامل بودجه (زیر ۳۵ میلیارد)", "نور مستقیم جنوب و پلان تفکیکی", "فرعی دنج و کم‌تردد"],
    },
    {
      propertyId: "prop-3980",
      code: "PR-3980",
      title: "واحد ۲۱۰ متری بوستان فرمانیه",
      dealType: "SALE",
      price: 36000000000,
      mortgage: 0,
      rent: 0,
      district: "فرمانیه",
      city: "تهران",
      rooms: 3,
      area: 210,
      score: 89,
      reasons: ["متراژ ایده‌آل متقاضی", "استخر و سونا فعال"],
    },
  ],
  communicationDrafts: {
    visitReminder: "جناب آقای دکتر رادمنش گرامی، پیرو هماهنگی انجام‌شده، بازدید واحد ۱۸۵ متری نیاوران امروز ساعت ۱۷:۳۰ با هماهنگی لابی‌من برگزار خواهد شد. مشتاق دیدار شما هستیم. {{agencyName}}.",
    postMeetingFollowup: "دکتر رادمنش عزیز، از حضور شما در نشست صمیمانه امروز سپاسگزاریم. موارد توافق‌شده سر قیمت متری ۱۹۰ در حال مکتوب‌سازی است. فردا پیش‌نویس را تقدیم حضورتان خواهم کرد.",
    newOptionsPitch: "دکتر رادمنش عزیز، یک فایل استثنایی ۱۸۵ متری در فرعی دنج گلستان شمالی نوساز با نور عالی جنوب ثبت شد که دقیقاً منطبق با معیارهای اعلامی شماست. پیشنهاد می‌کنم عصر امروز تایمی برای بازدید اختصاص دهید.",
  },
  model: "gemini-2.5-flash",
  engine: "pre-call-briefing-v2",
};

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
        {type === "property-completeness-score" && <PropertyCompletenessScoreMockup />}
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
        {type === "activity-ai-briefing-mockup" && <ActivityAiBriefingMockup />}
        {type === "notification-inbox-mockup" && <NotificationInboxMockup />}
        {type === "notification-types-matrix-mockup" && <NotificationTypesMatrixMockup />}
        {type === "notification-channels-mockup" && <NotificationChannelsMockup />}
        {type === "notification-web-push-mockup" && <NotificationWebPushMockup />}
        {type === "notification-quiet-hours-mockup" && <NotificationQuietHoursMockup />}
        {type === "notification-role-presets-mockup" && <NotificationRolePresetsMockup />}
        {type === "matching-desk-mockup" && <MatchingDeskMockup />}
        {type === "matching-calculator-mockup" && <MatchingCalculatorMockup />}
        {type === "matching-synonyms-mockup" && <MatchingSynonymsMockup />}
        {type === "matching-ai-reasons-mockup" && <MatchingAiReasonsMockup />}
        {type === "matching-near-misses-mockup" && <MatchingNearMissesMockup />}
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
    <Card className="mx-auto max-w-xl border-border bg-card p-4 sm:p-5 shadow-sm text-right">
      <div className="mb-4 border-b pb-3 flex items-center justify-between">
        <div>
          <h4 className="font-semibold text-foreground text-sm">فرم افزودن و ویرایش مشتری</h4>
          <p className="text-xs text-muted-foreground">ثبت مشخصات مشتری همراه با نقش‌های چندگانه و اعتبارسنجی آنی</p>
        </div>
      </div>
      <CustomerForm
        consultants={MOCK_CONSULTANTS}
        submitLabel="ثبت مشتری آزمایشی"
        onSuccess={(created) => {
          toast.success(`مشتری «${created.name}» با موفقیت ثبت شد`);
        }}
      />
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
    <Card className="mx-auto max-w-xl border-border bg-card p-4 sm:p-5 shadow-sm text-right space-y-3">
      <div className="border-b pb-3 flex items-center justify-between">
        <div>
          <h4 className="font-semibold text-foreground text-sm">ثبت آنی لید هم‌زمان با تعریف مشتری جدید (Quick Lead)</h4>
          <p className="text-xs text-muted-foreground">
            به محض انتخاب نقش خریدار یا مستأجر، بخش ثبت تقاضای اولیه فعال شده و مستقیماً وارد قیف فروش می‌شود.
          </p>
        </div>
      </div>
      <CustomerForm
        consultants={MOCK_CONSULTANTS}
        customer={{
          roles: [CustomerRole.BUYER],
          name: "مهندس کامران سهرابی",
          mobile: "09125551234",
          notes: "خریدار نقد نیاوران با اولویت تحویل ۳۰ روزه",
        }}
        submitLabel="ثبت مشتری و لید در قیف"
        onSuccess={(created) => {
          toast.success(`مشتری «${created.name}» همراه با لید اولیه با موفقیت ثبت شد`);
        }}
      />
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
/* 15.5 Property Completeness Score Mockup                                    */
/* -------------------------------------------------------------------------- */
function PropertyCompletenessScoreMockup() {
  const [activeTab, setActiveTab] = React.useState<"overview" | "breakdown" | "widget">("overview");

  const milestones = [
    {
      label: "اطلاعات پایه و هویتی",
      max: 40,
      earned: 40,
      desc: "عنوان، متراژ، شهر/محله، قیمت، مشخصات مالک، خواب",
      color: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: "تصاویر و مدارک گالری",
      max: 20,
      earned: 20,
      desc: "حداقل ۳ تصویر باکیفیت (تصویر در ثبت اولیه اختیاری است)",
      color: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: "موقعیت مکانی و نقشه",
      max: 15,
      earned: 5,
      desc: "آدرس و معبر ثبت‌شده (پین ماهواره‌ای هنوز ثبت نشده)",
      color: "text-amber-600 bg-amber-500/10 border-amber-500/20",
    },
    {
      label: "مشخصات فنی و سازه",
      max: 15,
      earned: 15,
      desc: "نما، دیزاین، کف، کابینت، پارکینگ، آسانسور، سن بنا",
      color: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: "سند حقوقی و امکانات",
      max: 10,
      earned: 5,
      desc: "امکانات انتخاب‌شده (وضعیت سند تکمیلی تعیین نشده)",
      color: "text-amber-600 bg-amber-500/10 border-amber-500/20",
    },
  ];

  const totalScore = milestones.reduce((acc, m) => acc + m.earned, 0); // 85%

  return (
    <Card className="mx-auto max-w-2xl border-border bg-card p-4 sm:p-5 text-right shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <SparklesIcon className="size-4 text-emerald-500" />
            سیستم نمره‌دهی و سنجش کیفیت ۱۰۰ امتیازی فایل ملکی
          </h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            ارزیابی دقیق مستندسازی فایل، محاسبه آنی در ویزارد و ویجت هوشمند ارتقا
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2Icon className="size-3.5" />
          <span>{toPersianDigits(totalScore)}٪ تکمیل (عالی)</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex rounded-lg bg-muted/50 p-1 text-xs">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={cn(
            "flex-1 rounded-md py-1.5 font-medium transition-colors cursor-pointer",
            activeTab === "overview"
              ? "bg-card text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          نوار ویزارد (زنده)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("breakdown")}
          className={cn(
            "flex-1 rounded-md py-1.5 font-medium transition-colors cursor-pointer",
            activeTab === "breakdown"
              ? "bg-card text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          تفکیک ۵ گانه اوزان
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("widget")}
          className={cn(
            "flex-1 rounded-md py-1.5 font-medium transition-colors cursor-pointer",
            activeTab === "widget"
              ? "bg-card text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          ویجت پرونده ملک
        </button>
      </div>

      {/* Tab 1: Wizard Live Header Banner */}
      {activeTab === "overview" && (
        <div className="space-y-3">
          <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5 text-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">کیفیت و درصد تکمیل فایل:</span>
                <span className="font-heading font-extrabold text-sm text-foreground">
                  {toPersianDigits(totalScore)}٪
                </span>
                <span className="rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  کیفیت عالی
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground hidden sm:inline">
                محاسبه بلادرنگ حین ورود اطلاعات
              </span>
            </div>

            {/* Progress bar */}
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted/70">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${totalScore}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
              <span>ثبت سریع پایه: ۴۰٪ (انجام شد)</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                آماده انتشار در سایت و ضریب تطابق حداکثری
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5">
              <div className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2Icon className="size-3.5" />
                رده عالی (≥ ۸۰٪)
              </div>
              <p className="text-muted-foreground mt-1">عکس کامل، موقعیت دقیق و مشخصات فنی کامل؛ اولویت اول معرفی به متقاضیان</p>
            </div>
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5">
              <div className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                <AlertCircleIcon className="size-3.5" />
                رده خوب (۵۰ تا ۷۹٪)
              </div>
              <p className="text-muted-foreground mt-1">اطلاعات پایه برای مذاکره آماده است؛ نیاز به افزودن عکس یا پین نقشه دارد</p>
            </div>
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-2.5">
              <div className="font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1">
                <AlertCircleIcon className="size-3.5" />
                نیازمند تکمیل (&lt; ۵۰٪)
              </div>
              <p className="text-muted-foreground mt-1">ثبت سریع اولیه با فیلدهای مینیمال؛ جهت عرضه رسمی نیازمند تکمیل جزئیات است.</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: 5-Part Weighting Breakdown */}
      {activeTab === "breakdown" && (
        <div className="space-y-2 text-xs">
          {milestones.map((m, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between rounded-lg border border-border/70 bg-card p-2.5 hover:bg-muted/20 transition-colors"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-foreground text-xs">{m.label}</span>
                  <span className="text-[10px] text-muted-foreground">({toPersianDigits(m.max)} امتیاز)</span>
                </div>
                <p className="text-[11px] text-muted-foreground">{m.desc}</p>
              </div>
              <div className="text-left font-mono">
                <span className={cn("rounded-md border px-2 py-0.5 font-bold text-xs", m.color)}>
                  {toPersianDigits(m.earned)} / {toPersianDigits(m.max)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Actionable Property Completeness Widget */}
      {activeTab === "widget" && (
        <div className="rounded-xl border border-primary/20 bg-muted/10 p-3.5 text-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-bold text-foreground block">ویجت هوشمند ارتقای کیفیت در صفحه جزئیات ملک</span>
              <span className="text-[11px] text-muted-foreground">چک‌لیست اقلام کسری همراه با هدایت مستقیم به گام ویرایش</span>
            </div>
            <Badge variant="outline" className="text-[11px]">
              ۲ قلم مانده تا ۱۰۰٪
            </Badge>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 text-xs">
              <div className="flex items-center gap-2">
                <AlertCircleIcon className="size-4 text-amber-600 shrink-0" />
                <div>
                  <span className="font-semibold text-foreground">پین دقیق لوکیشن روی نقشه ماهواره‌ای</span>
                  <span className="text-[10px] text-muted-foreground block">۱۰ نمره نهایی بخش موقعیت مکانی</span>
                </div>
              </div>
              <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 cursor-pointer">
                تکمیل در گام ۲ <ArrowLeftIcon className="size-3" />
              </Button>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 text-xs">
              <div className="flex items-center gap-2">
                <AlertCircleIcon className="size-4 text-amber-600 shrink-0" />
                <div>
                  <span className="font-semibold text-foreground">تعیین وضعیت سند و نوع واگذاری</span>
                  <span className="text-[10px] text-muted-foreground block">۵ نمره بخش سند و امکانات</span>
                </div>
              </div>
              <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 cursor-pointer">
                تکمیل در گام ۵ <ArrowLeftIcon className="size-3" />
              </Button>
            </div>
          </div>

          <p className="text-[10px] text-muted-foreground text-center pt-1">
            «کلیک روی دکمه هر قلم، مشاور را مستقیماً به مرحله ویرایش مربوطه (مثلاً properties/AML-102/edit?step=2) هدایت می‌کند.»
          </p>
        </div>
      )}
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
    <div className="max-w-2xl mx-auto rounded-2xl border border-border bg-card p-4 sm:p-6 text-right shadow-sm space-y-4">
      <div className="border-b pb-3 flex items-center justify-between">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <KanbanIcon className="size-4 text-primary" />
            فرم ایجاد و ویرایش سرنخ تقاضا در قیف فروش
          </h4>
          <p className="text-xs text-muted-foreground">
            تدقیق مشخصات ملک درخواستی، ارقام مالی و بودجه، متراژ، تعداد خواب و محله‌های اولویت‌دار متقاضی
          </p>
        </div>
      </div>
      <LeadForm
        customers={MOCK_CUSTOMERS}
        consultants={MOCK_CONSULTANTS}
        defaultCustomerId="cust-1"
        onSuccess={(lead) => {
          toast.success("سرنخ تقاضا با موفقیت در پایپ‌لاین فروش ثبت شد");
        }}
      />
    </div>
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
      {/* Central Hub Card (Real ActivityCard) */}
      <div className="relative z-10 w-full max-w-xl space-y-2">
        <div className="flex items-center justify-between text-xs px-1">
          <span className="font-bold text-foreground">کارت پیگیری به عنوان هاب مرکزی سیستم:</span>
          <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px]">
            هسته اتصال ۴ جانبه (Activity Hub)
          </Badge>
        </div>
        <ActivityCard
          activity={MOCK_TODAY_ACT_1}
          customer={MOCK_CUSTOMERS[0]}
          consultant={MOCK_CONSULTANTS[0]}
          propertyLabel="گلستان شمالی · ۱۸۵ متر ۳ خواب"
          leadLabel="خرید آپارتمان نیاوران (لید #LD-4091)"
          aiPriority={MOCK_AI_PRIORITY_2}
          canComplete
          canEdit
        />
      </div>

      {/* 4 Surrounding Connected Nodes */}
      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Node 1: Customer */}
        <div className="relative rounded-xl border border-primary/30 bg-primary/5 p-4 text-right shadow-sm transition-all hover:border-primary/60">
          <div className="flex items-center justify-between">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary/20 text-primary">
              <UserIcon className="size-4" />
            </span>
            <Badge variant="outline" className="text-[10px] text-primary border-primary/30">
              طرف اول (متقاضی)
            </Badge>
          </div>
          <h5 className="mt-2 text-sm font-bold text-foreground">دکتر علیرضا رادمنش</h5>
          <p className="mt-1 text-xs text-muted-foreground">مشتری خریدار VIP با بودجه نقد ۳۵ میلیارد</p>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-primary font-mono" dir="ltr">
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
        <div className="relative rounded-xl border border-primary/30 bg-primary/5 p-4 text-right shadow-sm transition-all hover:border-primary/60">
          <div className="flex items-center justify-between">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary/20 text-primary">
              <HandshakeIcon className="size-4" />
            </span>
            <Badge variant="outline" className="text-[10px] text-primary border-primary/30">
              اتاق قرارداد
            </Badge>
          </div>
          <h5 className="mt-2 text-sm font-bold text-foreground">پرونده #DL-104 (رزرو نشست)</h5>
          <p className="mt-1 text-xs text-muted-foreground">هدایت مستقیم پس از توافق بازدید</p>
          <div className="mt-3 text-[11px] text-primary font-medium">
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
  const [activities, setActivities] = React.useState<Activity[]>([
    MOCK_OVERDUE_ACT_1,
    MOCK_OVERDUE_ACT_2,
    MOCK_TODAY_ACT_1,
    MOCK_TODAY_ACT_2,
    MOCK_UPCOMING_ACT_1,
    MOCK_UPCOMING_ACT_2,
  ]);
  const [completeOpen, setCompleteOpen] = React.useState(false);
  const [selectedActivity, setSelectedActivity] = React.useState<Activity | null>(null);

  const handleReschedule = (act: Activity, targetIso: string) => {
    toast.success(`فعالیت «${act.title}» با موفقیت به زمان پیشنهادی هوش مصنوعی منتقل شد`);
    setActivities((prev) =>
      prev.map((a) => (a.id === act.id ? { ...a, scheduledAt: targetIso } : a))
    );
  };

  const handleComplete = (act: Activity) => {
    setSelectedActivity(act);
    setCompleteOpen(true);
  };

  const overdueActs = activities.filter((a) => a.id.includes("overdue"));
  const todayActs = activities.filter((a) => a.id.includes("today"));
  const upcomingActs = activities.filter((a) => a.id.includes("upcoming"));

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 text-right shadow-sm space-y-4">
      {/* Header & Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <KanbanIcon className="size-4 text-primary" />
            میزکار روزانه مشاور (مدیریت وظایف و پیگیری‌ها)
          </h4>
          <p className="text-xs text-muted-foreground">
            ستون‌های سه‌گانه با قابلیت‌های تعاملی، اولویت‌بندی هوش مصنوعی و تمدید سریع معوقات
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">همه ({activities.length})</Badge>
          <Badge variant="outline" className="text-xs">معوق ({overdueActs.length})</Badge>
          <Badge variant="outline" className="text-xs">امروز ({todayActs.length})</Badge>
          <Badge variant="outline" className="text-xs">آتی ({upcomingActs.length})</Badge>
        </div>
      </div>

      {/* 3 Columns with REAL ActivityCard components */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Column 1: Overdue */}
        <div className="flex flex-col rounded-xl border border-destructive/30 bg-destructive/5 p-3 space-y-3">
          <div className="flex items-center justify-between border-b border-destructive/20 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-destructive animate-pulse" />
              <span className="font-bold text-xs text-destructive">معوقات (Overdue)</span>
            </div>
            <Badge className="bg-destructive text-destructive-foreground text-[10px] px-1.5 py-0.5">{overdueActs.length} مورد</Badge>
          </div>
          <ActivityCard
            activity={activities[0]}
            customer={MOCK_CUSTOMERS[2]}
            consultant={MOCK_CONSULTANTS[0]}
            variant="board"
            aiPriority={MOCK_AI_PRIORITY_1}
            canComplete
            canEdit
            canDelete
            onReschedule={handleReschedule}
            onComplete={handleComplete}
          />
          <ActivityCard
            activity={activities[1]}
            customer={MOCK_CUSTOMERS[1]}
            consultant={MOCK_CONSULTANTS[0]}
            variant="board"
            canComplete
            canEdit
            canDelete
            onComplete={handleComplete}
          />
        </div>

        {/* Column 2: Today */}
        <div className="flex flex-col rounded-xl border border-primary/30 bg-primary/5 p-3 space-y-3">
          <div className="flex items-center justify-between border-b border-primary/20 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-primary" />
              <span className="font-bold text-xs text-primary">برنامه امروز (Today)</span>
            </div>
            <Badge className="bg-primary text-primary-foreground text-[10px] px-1.5 py-0.5">{todayActs.length} مورد</Badge>
          </div>
          <ActivityCard
            activity={activities[2]}
            customer={MOCK_CUSTOMERS[0]}
            consultant={MOCK_CONSULTANTS[0]}
            propertyLabel="گلستان شمالی · ۱۸۵ متر ۳ خواب"
            leadLabel="خرید آپارتمان نیاوران"
            variant="board"
            aiPriority={MOCK_AI_PRIORITY_2}
            canComplete
            canEdit
            canDelete
            onComplete={handleComplete}
          />
          <ActivityCard
            activity={activities[3]}
            customer={MOCK_CUSTOMERS[0]}
            secondaryCustomer={MOCK_CUSTOMERS[1]}
            consultant={MOCK_CONSULTANTS[1]}
            propertyLabel="گلستان شمالی کد #PR-8902"
            variant="board"
            canComplete
            canEdit
            canDelete
            onComplete={handleComplete}
          />
        </div>

        {/* Column 3: Upcoming */}
        <div className="flex flex-col rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-3">
          <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500" />
              <span className="font-bold text-xs text-emerald-700 dark:text-emerald-400">برنامه‌های آتی (Upcoming)</span>
            </div>
            <Badge className="bg-emerald-600 text-white text-[10px] px-1.5 py-0.5">{upcomingActs.length} مورد</Badge>
          </div>
          <ActivityCard
            activity={activities[4]}
            customer={MOCK_CUSTOMERS[2]}
            consultant={MOCK_CONSULTANTS[0]}
            propertyLabel="زعفرانیه · ۲۱۰ متر"
            variant="board"
            canComplete
            canEdit
            canDelete
            onComplete={handleComplete}
          />
          <ActivityCard
            activity={activities[5]}
            customer={MOCK_CUSTOMERS[0]}
            consultant={MOCK_CONSULTANTS[0]}
            variant="board"
            canComplete
            canEdit
            canDelete
            onComplete={handleComplete}
          />
        </div>
      </div>

      {/* Real CompleteActivityDialog Integration */}
      <CompleteActivityDialog
        open={completeOpen}
        onOpenChange={setCompleteOpen}
        activity={selectedActivity}
        onComplete={async (id, data) => {
          toast.success("فعالیت با موفقیت تکمیل شد و خروجی ثبت گردید");
          setCompleteOpen(false);
          return (selectedActivity || activities[0]) as Activity;
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 23. Activity Form Mockup                                                    */
/* -------------------------------------------------------------------------- */
function ActivityFormMockup() {
  return (
    <div className="max-w-2xl mx-auto rounded-2xl border border-border bg-card p-4 sm:p-6 text-right shadow-sm space-y-4">
      <div className="border-b pb-3 flex items-center justify-between">
        <div>
          <h4 className="font-bold text-sm text-foreground">فرم ایجاد و ویرایش پیگیری</h4>
          <p className="text-xs text-muted-foreground">تنظیم زمان‌بندی، دکمه ثبت سریع مشتری جدید، قالب‌های متنی سریع و هماهنگی پیامکی</p>
        </div>
      </div>
      <ActivityForm
        customers={MOCK_CUSTOMERS}
        consultants={MOCK_CONSULTANTS}
        defaultCustomerId="cust-1"
        defaultType={ActivityType.VISIT}
        defaultScheduledAt="2026-11-08T17:30:00"
        submitLabel="ثبت و هماهنگی آزمایشی"
        onSuccess={(created) => {
          toast.success(`فعالیت «${created.title}» با موفقیت ثبت شد`);
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 24. Activity Dual Party Mockup                                              */
/* -------------------------------------------------------------------------- */
function ActivityDualPartyMockup() {
  const restrictedCustomer = {
    ...MOCK_CUSTOMERS[1],
    contactRestricted: true,
    maskedMobile: "0918***4321",
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-4">
      {/* Banner */}
      <div className="rounded-xl border border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 p-3.5 text-center">
        <Badge className="bg-primary text-primary-foreground text-xs mb-1">ویژگی انحصاری Dual-Party</Badge>
        <h4 className="font-bold text-sm text-foreground">
          نشست هم‌زمان خریدار و فروشنده در یک رکورد پیگیری واحد
        </h4>
        <p className="text-xs text-muted-foreground mt-0.5">
          جلوگیری از ایجاد پیگیری‌های تکراری، ثبت خودکار در سابقه هر دو پرونده مشتری و حفاظت امنیتی از شماره‌ها
        </p>
      </div>

      {/* Two Real Activity Cards */}
      <div className="space-y-4">
        {/* Card 1: Standard Dual Party Card */}
        <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/[0.02] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-primary">
              ۱. کارت نشست دوطرفه در میزکار (خریدار دکتر رادمنش + فروشنده مهندس افشار):
            </span>
            <Badge className="bg-primary text-primary-foreground text-[10px]">نشست مشترک</Badge>
          </div>
          <ActivityCard
            activity={MOCK_TODAY_ACT_2}
            customer={MOCK_CUSTOMERS[0]}
            secondaryCustomer={MOCK_CUSTOMERS[1]}
            consultant={MOCK_CONSULTANTS[1]}
            propertyLabel="گلستان شمالی · کد #PR-8902 (۱۸۵ متر ۳ خواب)"
            leadLabel="نشست توافق ثمن معامله"
            canComplete
            canEdit
            canDelete
          />
        </div>

        {/* Card 2: Security Masked Proxy View for Colleagues */}
        <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/[0.02] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <LockIcon className="size-3.5 text-primary" />
              <span className="font-bold text-primary">
                ۲. نمایش امنیتی پروکسی برای سایر مشاوران (شماره ماسک‌شده و ارسال خودکار سرور):
              </span>
            </div>
            <Badge variant="outline" className="text-primary border-primary/30 text-[10px]">امنیت داده‌ها</Badge>
          </div>
          <ActivityCard
            activity={{
              ...MOCK_TODAY_ACT_2,
              id: "act-masked-demo",
              title: "هماهنگی نشست (مشاهده از کارتابل همکار بدون افشای شماره خام)",
            }}
            customer={MOCK_CUSTOMERS[0]}
            secondaryCustomer={restrictedCustomer}
            consultant={MOCK_CONSULTANTS[0]}
            propertyLabel="گلستان شمالی · ۱۸۵ متر"
            canComplete
            canEdit
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 25. Activity Complete Mockup                                                */
/* -------------------------------------------------------------------------- */
function ActivityCompleteMockup() {
  const initialAct: Activity = {
    ...MOCK_TODAY_ACT_1,
    title: "بازدید واحد ۱۸۵ متری گلستان شمالی (نیاز به ثبت نتیجه)",
  };
  const [act, setAct] = React.useState<Activity>(initialAct);
  const [nextAct, setNextAct] = React.useState<Activity | null>(null);
  const [open, setOpen] = React.useState(false);
  const [leadAdvanced, setLeadAdvanced] = React.useState(false);

  const isCompleted = act.status === ActivityStatus.COMPLETED;

  const handleReset = () => {
    setAct(initialAct);
    setNextAct(null);
    setLeadAdvanced(false);
    toast.info("وضعیت فرم تکمیل بازنشانی شد");
  };

  return (
    <div className="max-w-2xl mx-auto rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-4">
      {/* Top Banner explaining the live component */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <SparklesIcon className="size-4 text-emerald-600 animate-pulse" />
            <h5 className="font-bold text-xs text-emerald-800 dark:text-emerald-300">
              دیالوگ تکمیل فعالیت و ثبت دستاورد جلسه
            </h5>
          </div>
          <p className="text-[11px] text-muted-foreground">
            روی دکمه «تکمیل فعالیت» در کارت زیر کلیک کنید تا خروجی جلسه، تغییر مرحله لید و پیگیری بعدی را بررسی کنید.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isCompleted && (
            <Button size="sm" variant="outline" className="text-xs gap-1" onClick={handleReset}>
              <RotateCcwIcon className="size-3.5" />
              <span>بازنشانی</span>
            </Button>
          )}
          <Button
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 shadow-xs"
            onClick={() => setOpen(true)}
            disabled={isCompleted}
          >
            <CheckCircle2Icon className="size-4" />
            <span>{isCompleted ? "فعالیت تکمیل شده" : "تکمیل فعالیت"}</span>
          </Button>
        </div>
      </div>

      {/* Real ActivityCard in Pending or Completed state */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground">
            {isCompleted ? "۱. کارت فعالیت پس از تکمیل و ثبت نتیجه:" : "۱. کارت فعالیت در انتظار پیگیری (روی دکمه تکمیل کلیک کنید):"}
          </span>
          <Badge variant={isCompleted ? "default" : "outline"} className={isCompleted ? "bg-emerald-600 text-white text-[11px]" : "text-[11px]"}>
            {isCompleted ? "تکمیل‌شده (COMPLETED)" : "در انتظار انجام"}
          </Badge>
        </div>
        <ActivityCard
          activity={act}
          customer={MOCK_CUSTOMERS[0]}
          consultant={MOCK_CONSULTANTS[0]}
          leadLabel="خرید آپارتمان · نیاوران"
          propertyLabel="گلستان شمالی، ۱۸۵ متر، کلید نخورده"
          canComplete={!isCompleted}
          onComplete={() => setOpen(true)}
        />
      </div>

      {/* If completed, show lead stage advancement badge and outcome note */}
      {isCompleted && (
        <div className="space-y-3 pt-1">
          {act.outcomeNote && (
            <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-1">
              <span className="text-xs font-bold text-foreground">یادداشت خروجی و دستاورد ثبت‌شده:</span>
              <p className="text-xs text-muted-foreground leading-relaxed">{act.outcomeNote}</p>
            </div>
          )}

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUpIcon className="size-4 text-amber-600" />
              <div>
                <span className="font-bold text-xs text-foreground">هدایت مرحله‌ای وضعیت لید خریدار</span>
                <p className="text-[11px] text-muted-foreground">وضعیت مشتری از «هماهنگی بازدید» به «مذاکره فعال (NEGOTIATION)» ارتقا یافت.</p>
              </div>
            </div>
            <Badge className="bg-amber-600 text-white text-[10px]">قیف فروش آپدیت شد</Badge>
          </div>
        </div>
      )}

      {/* If next activity was scheduled, show the newly created follow-up card! */}
      {nextAct && (
        <div className="space-y-2 pt-2 border-t border-dashed border-border/80">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-primary">
              <CheckIcon className="size-4" />
              <span className="text-xs font-bold">۲. فعالیت بعدی ایجادشده در زنجیره فروش (اتوماتیک):</span>
            </div>
            <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px]">زنجیره پیگیری فعال</Badge>
          </div>
          <ActivityCard
            activity={nextAct}
            customer={MOCK_CUSTOMERS[0]}
            consultant={MOCK_CONSULTANTS[0]}
            leadLabel="خرید آپارتمان · نیاوران"
            canComplete={true}
          />
        </div>
      )}

      {/* Real CompleteActivityDialog Instance */}
      <CompleteActivityDialog
        open={open}
        onOpenChange={setOpen}
        activity={act}
        onComplete={async (id, data) => {
          const updated: Activity = {
            ...act,
            status: ActivityStatus.COMPLETED,
            completedAt: new Date().toISOString(),
            outcome: (data.outcome as ActivityOutcome) || ActivityOutcome.VISIT_DONE,
            outcomeNote: data.outcomeNote || data.description || "مشتری نقشه و نور را کاملاً پسندید و آماده نشست با فروشنده شد.",
          };
          setAct(updated);
          setLeadAdvanced(true);
          return updated;
        }}
        onCreateNext={async (data) => {
          const next: Activity = {
            id: `act-next-${Date.now()}`,
            customerId: data.customerId,
            consultantId: data.consultantId || act.consultantId,
            type: data.type,
            title: data.title || "نشست مذاکره و پیش‌قرارداد در دفتر",
            description: data.description || "تنظیم جلسه نهایی با حضور مالک و خریدار.",
            status: ActivityStatus.PENDING,
            scheduledAt: data.scheduledAt,
            completedAt: null,
            createdAt: new Date().toISOString(),
          };
          setNextAct(next);
          return next;
        }}
        onSuccess={() => {
          setOpen(false);
          toast.success("فعالیت تکمیل شد و خروجی در پایپ‌لاین ثبت گردید");
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 26. Activity SMS Flow Mockup                                                */
/* -------------------------------------------------------------------------- */
function ActivitySmsFlowMockup() {
  const { agency } = useAgency();
  const [open, setOpen] = React.useState(false);
  const preview = React.useMemo(
    () => resolveAgencyPlaceholders(MOCK_SMS_PREVIEW, agency),
    [agency],
  );

  return (
    <div className="rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-4">
      {/* Interactive Trigger Button */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <SparklesIcon className="size-4 text-primary animate-pulse" />
            <h5 className="font-bold text-xs text-primary">
              پیش‌نمایش و تایید پیامک‌های هماهنگی
            </h5>
          </div>
          <p className="text-[11px] text-muted-foreground">
            روی دکمه روبه‌رو کلیک کنید تا متغیر داینامیک #ACTIVITY_TYPE#، برآورد هزینه و پیامک‌های ارسالی به خریدار، فروشنده، مشاور و مدیر ارشد را ببینید.
          </p>
        </div>
        <Button
          size="sm"
          className="bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-xs"
          onClick={() => setOpen(true)}
        >
          <MessageSquareIcon className="size-4" />
          <span>مشاهده پیش‌نمایش پیامک</span>
        </Button>
      </div>

      {/* Real ActivityCard with SMS coordination */}
      <div className="space-y-1.5 pb-2 border-b">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-foreground">کارت پیگیری با هماهنگی خودکار پیامکی دو مرحله‌ای:</span>
          <Badge variant="outline" className="text-primary border-primary/30 text-[10px]">هماهنگی پیامکی</Badge>
        </div>
        <ActivityCard
          activity={MOCK_TODAY_ACT_1}
          customer={MOCK_CUSTOMERS[0]}
          consultant={MOCK_CONSULTANTS[0]}
          propertyLabel="گلستان شمالی · ۱۸۵ متر ۳ خواب"
          leadLabel="خرید آپارتمان ۳ خوابه نیاوران"
          canComplete
          canEdit
        />
      </div>

      {/* Title */}
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-sm text-foreground">
            <MessageSquareIcon className="size-4 text-primary" />
            موتور هماهنگی پیامکی دو مرحله‌ای (SMS Coordination Engine)
          </h4>
          <p className="text-xs text-muted-foreground">
            پیش‌نمایش، برآورد هزینه، ارسال آنی تاییدیه و صف‌بندی یادآوری خودکار ۱ ساعت قبل
          </p>
        </div>
        <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
          Dual-Party SMS
        </Badge>
      </div>

      {/* 3 Phases Stepper */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Phase 1: Preview & Cost */}
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="text-[10px] text-primary border-primary/30">
              مرحله ۱: پیش‌نمایش
            </Badge>
            <span className="text-[10px] font-mono text-muted-foreground">Preview</span>
          </div>
          <h5 className="font-bold text-xs">برآورد هزینه و تایید مشاور</h5>
          <div className="space-y-1 text-[11px] text-muted-foreground">
            <div className="flex justify-between"><span>تعداد پیامک:</span><strong>۲ گیرنده</strong></div>
            <div className="flex justify-between"><span>تعداد پارت:</span><strong>۳ پارت فارسی</strong></div>
            <div className="flex justify-between"><span>هزینه کل:</span><strong className="text-primary">۲,۸۵۰ ریال</strong></div>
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

      {/* Real SmsConfirmDialog Instance */}
      <SmsConfirmDialog
        open={open}
        onOpenChange={setOpen}
        preview={preview}
        onConfirm={() => {
          toast.success("پیامک‌های هماهنگی به صورت آزمایشی ارسال شدند");
          setOpen(false);
        }}
        customerLabel="دکتر علیرضا رادمنش"
        appointmentLabel="پنج‌شنبه ۲۹ شهریور ساعت ۱۷:۳۰"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 27. Activity SA Conflict Mockup                                             */
/* -------------------------------------------------------------------------- */
function ActivitySaConflictMockup() {
  const [selectedDate, setSelectedDate] = React.useState<Date | null>(() => new Date());
  const [conflictOpen, setConflictOpen] = React.useState(false);
  const [activitiesList, setActivitiesList] = React.useState<Activity[]>([
    MOCK_OVERDUE_ACT_1,
    MOCK_TODAY_ACT_1,
    MOCK_TODAY_ACT_2,
    MOCK_UPCOMING_ACT_1,
    MOCK_UPCOMING_ACT_2,
    MOCK_NEXT_WEEK_ACT_1,
    MOCK_NEXT_WEEK_ACT_2,
  ]);

  const selectedDayActivities = React.useMemo(() => {
    if (!selectedDate) return [];
    return activitiesList.filter((a) => isSameDay(new Date(a.scheduledAt), selectedDate));
  }, [activitiesList, selectedDate]);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-5">
      {/* Interactive Trigger & Explanation */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <SparklesIcon className="size-4 text-amber-600 animate-pulse" />
            <h5 className="font-bold text-xs text-amber-800 dark:text-amber-300">
              تقویم هوشمند شمسی ماهانه و مدیریت تداخل حضور مدیر
            </h5>
          </div>
          <p className="text-[11px] text-muted-foreground">
            روی روزهای مختلف تقویم کلیک کنید تا فعالیت‌ها و نشست‌های آن روز نمایش داده شوند. برای تست تداخل و ساعات آزاد مدیر روی دکمه زیر کلیک کنید.
          </p>
        </div>
        <Button
          size="sm"
          className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5 shadow-xs"
          onClick={() => setConflictOpen(true)}
        >
          <CalendarDaysIcon className="size-4" />
          <span>بررسی هوشمند تداخل تقویم</span>
        </Button>
      </div>

      {/* Real CalendarView Component */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground">
            تقویم ماهانه پیگیری‌ها و جلسات:
          </span>
          <Badge variant="outline" className="text-[10px]">
            تقویم شمسی · ناوبری ماه‌ها و نقاط فعالیت
          </Badge>
        </div>
        <CalendarView
          activities={activitiesList}
          selectedDate={selectedDate}
          onSelectDay={(d) => {
            setSelectedDate(d);
            toast.info("برنامه‌های روز انتخاب‌شده در پنل زیر لود شدند.");
          }}
        />
      </div>

      {/* Conflict Warning & Manager Presence Banner */}
      <div className="rounded-xl border-2 border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-xs">
            <AlertTriangleIcon className="size-4" />
            <span>هشدار تداخل زمانی: نشست مشترک نیازمند هماهنگی مدیر ارشد است!</span>
          </div>
          <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px]">
            Smart Conflict Guard
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          ساعت مدنظر با جلسه پیشین مشاور و همچنین تقویم مدیر قرارداد هم‌پوشانی دارد. با کلیک بر روی دکمه رفع تداخل، اسلات‌های خالی بهینه پیشنهاد داده می‌شوند.
        </p>
        <div className="pt-1 flex items-center justify-end">
          <Button
            size="sm"
            variant="outline"
            className="border-amber-500/40 bg-card hover:bg-amber-500/20 text-xs gap-1.5"
            onClick={() => setConflictOpen(true)}
          >
            <span>مشاهده بازه‌های آزاد مدیر قرارداد و اتاق جلسات</span>
            <ArrowLeftIcon className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Day Detail Panel / Activities for selected day */}
      <div className="space-y-2 pt-2 border-t border-border">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground">
            فعالیت‌های روز انتخاب‌شده در تقویم:
          </span>
          <Badge variant="secondary" className="text-[10px]">
            {selectedDayActivities.length} برنامه در این روز
          </Badge>
        </div>
        <DayDetailPanel
          date={selectedDate}
          activities={selectedDayActivities}
          customers={MOCK_CUSTOMERS}
          consultants={MOCK_CONSULTANTS}
          canComplete={true}
          canEdit={false}
          canDelete={false}
          canCreate={false}
          onComplete={(act) => {
            toast.success(`فعالیت «${act.title}» آماده تکمیل است.`);
          }}
        />
      </div>

      {/* Manager Presence Feature Banner */}
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheckIcon className="size-4" />
          </span>
          <div>
            <strong className="text-foreground">حضور مدیر معاملات (سرپرست رنج) در جلسه</strong>
            <p className="text-muted-foreground text-[11px]">
              رزرو خودکار اتاق جلسات VIP شماره ۱ و ارسال پیامک دعوت رسمی به مهندس مرادی
            </p>
          </div>
        </div>
        <Badge className="bg-primary text-primary-foreground text-xs">
          ✓ هماهنگی فعال
        </Badge>
      </div>

      {/* Real SaConflictDialog Instance */}
      <SaConflictDialog
        open={conflictOpen}
        onOpenChange={setConflictOpen}
        availability={MOCK_SA_AVAILABILITY}
        onPickSlot={(slot) => {
          toast.success(`اسلات پیشنهادی «${slot.label || slot.start}» انتخاب و در تقویم هماهنگ شد!`);
          setConflictOpen(false);
        }}
        resolveCustomerName={(id) => MOCK_CUSTOMERS.find((c) => c.id === id)?.name}
        resolveConsultantName={(id) => MOCK_CONSULTANTS.find((u) => u.id === id)?.name}
      />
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
          تفکیک کاربردی در میزکار
        </Badge>
      </div>

      {/* Two Real Activity Cards Side-by-Side */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Lead Linked Card */}
        <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.02] p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-amber-700 dark:text-amber-400">۱. فعالیت متصل به لید (فاز قبل از قرارداد):</span>
            <Badge className="bg-amber-600 text-white text-[10px]">هدایت تقاضا</Badge>
          </div>
          <ActivityCard
            activity={MOCK_TODAY_ACT_1}
            customer={MOCK_CUSTOMERS[0]}
            consultant={MOCK_CONSULTANTS[0]}
            leadLabel="خرید آپارتمان · نیاوران (لید مرتبط #LD-4091)"
            propertyLabel="گلستان شمالی · ۱۸۵ متر ۳ خواب"
            canComplete
            canEdit
          />
        </div>

        {/* Deal Linked Card */}
        <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/[0.02] p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-primary">۲. فعالیت متصل به معامله (فاز بعد از قرارداد):</span>
            <Badge className="bg-primary text-primary-foreground text-[10px]">تعهدات قرارداد</Badge>
          </div>
          <ActivityCard
            activity={MOCK_UPCOMING_ACT_2}
            customer={MOCK_CUSTOMERS[0]}
            consultant={MOCK_CONSULTANTS[0]}
            leadLabel="معامله مرتبط #DL-104 (فاز تعهدات مالی و حقوقی)"
            propertyLabel="مبایعه‌نامه نهایی گلستان شمالی · وصول چک ثمن"
            canComplete
            canEdit
          />
        </div>
      </div>

      {/* Two Comparative Columns */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-2 border-t border-border/80">
        {/* Lead Column (Amber) */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.03] p-4 space-y-3">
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

        {/* Deal Column (Primary Theme) */}
        <div className="rounded-xl border border-primary/30 bg-primary/[0.03] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-primary/20 pb-2">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/20 text-primary font-bold">
                🤝
              </span>
              <div>
                <h5 className="font-bold text-xs text-foreground">معامله مرتبط (Linked Deal)</h5>
                <span className="text-[10px] text-muted-foreground">فاز بعد از قرارداد (Post-Deal Execution)</span>
              </div>
            </div>
            <Badge className="bg-primary text-primary-foreground text-[10px]">تعهدات قرارداد</Badge>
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
              <p className="font-medium text-primary">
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

/* -------------------------------------------------------------------------- */
/* 29. Activity AI Briefing Mockup                                             */
/* -------------------------------------------------------------------------- */
function ActivityAiBriefingMockup() {
  const { agency } = useAgency();
  const [open, setOpen] = React.useState(false);
  const briefing = React.useMemo(
    () => resolveAgencyPlaceholders(MOCK_PRE_CALL_BRIEFING, agency),
    [agency],
  );

  return (
    <div className="max-w-2xl mx-auto rounded-2xl border border-border bg-card p-5 text-right shadow-sm space-y-4">
      {/* Interactive Trigger Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <SparklesIcon className="size-4 text-primary animate-pulse" />
            <h5 className="font-bold text-xs text-primary">
              آماده‌سازی هوشمند پیش از تماس (Pre-Call Briefing)
            </h5>
          </div>
          <p className="text-[11px] text-muted-foreground">
            روی آیکون جرقه هوش مصنوعی ⚡ در کارت زیر یا دکمه روبه‌رو کلیک کنید تا دیالوگ باز شود.
          </p>
        </div>
        <Button
          size="sm"
          className="bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-xs"
          onClick={() => setOpen(true)}
        >
          <SparklesIcon className="size-4" />
          <span>مشاهده بریفینگ هوشمند</span>
        </Button>
      </div>

      {/* Real ActivityCard with AI trigger */}
      <div className="space-y-1.5 pb-2 border-b">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-foreground">کارت پیگیری (کلیک روی آیکون جرقه ⚡ بریفینگ را باز می‌کند):</span>
          <Badge variant="outline" className="text-primary border-primary/30 text-[10px]">دستیار هوش مصنوعی</Badge>
        </div>
        <ActivityCard
          activity={MOCK_TODAY_ACT_1}
          customer={MOCK_CUSTOMERS[0]}
          consultant={MOCK_CONSULTANTS[0]}
          propertyLabel="گلستان شمالی · ۱۸۵ متر ۳ خواب"
          leadLabel="خرید آپارتمان ۳ خوابه نیاوران"
          aiPriority={MOCK_AI_PRIORITY_2}
          preloadedBriefingData={briefing}
          canComplete
          canEdit
        />
      </div>

      {/* Summary Highlight Card */}
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold text-primary">
            <CheckCircle2Icon className="size-4 text-primary" />
            خلاصه اجرایی ۳ خطی سوابق و رفتار متقاضی (تولیدشده با هوش مصنوعی)
          </span>
          <Badge variant="outline" className="text-[10px] text-primary border-primary/30">
            ۳ خط طلایی
          </Badge>
        </div>
        <ul className="space-y-1.5 text-xs text-foreground leading-relaxed pr-1">
          {briefing.threeLineSummary.map((line, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="size-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Real-time Matched Properties */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-foreground flex items-center gap-1.5">
            <Building2Icon className="size-4 text-primary" />
            فایل‌های ملکی جدید و کاملاً منطبق (پیشنهاد پشت خط)
          </span>
          <span className="text-[11px] text-muted-foreground">استخراج آنی از دیتابیس فایل‌ها</span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {briefing.matchedProperties.map((prop) => (
            <div
              key={prop.propertyId}
              className="rounded-xl border border-border/80 bg-muted/20 p-2.5 space-y-1.5 hover:border-primary/40 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-foreground">{prop.title}</span>
                <Badge className="bg-emerald-600 text-white text-[10px]">{prop.score}٪ تطابق</Badge>
              </div>
              <div className="text-[11px] text-muted-foreground flex justify-between">
                <span>{prop.district} · {prop.rooms} خواب</span>
                <strong className="text-foreground">{(prop.price / 1000000000).toFixed(1)} میلیارد</strong>
              </div>
              <p className="text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">
                ✓ {prop.reasons[0]}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Real PreCallBriefingDialog Component */}
      <PreCallBriefingDialog
        open={open}
        onOpenChange={setOpen}
        activity={MOCK_TODAY_ACT_1}
        customer={MOCK_CUSTOMERS[0]}
        preloadedData={briefing}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Notifications Article Mockups                                              */
/* -------------------------------------------------------------------------- */

interface MockNotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  time: string;
  priority: "high" | "normal" | "low";
  read: boolean;
  category: "lead" | "deal" | "activity" | "system";
}

const INITIAL_MOCK_NOTIFICATIONS: MockNotificationItem[] = [
  {
    id: "notif-1",
    type: "lead.assigned",
    title: "سرنخ جدید به شما ارجاع شد",
    body: "متقاضی خرید آپارتمان ۱۸۰ متری در پاسداران (احمد پورمند) با بودجه ۲۴ میلیارد به شما اختصاص یافت.",
    time: "۵ دقیقه پیش",
    priority: "high",
    read: false,
    category: "lead",
  },
  {
    id: "notif-2",
    type: "lead.sla_warning",
    title: "هشدار SLA پاسخ اول",
    body: "تنها ۷ دقیقه تا اتمام مهلت استاندارد تماس اول با سرنخ جدید (مهندس سلیمانی) باقی مانده است.",
    time: "۱۵ دقیقه پیش",
    priority: "high",
    read: false,
    category: "lead",
  },
  {
    id: "notif-3",
    type: "activity.soon",
    title: "قرار نزدیک: جلسه نشست حضوری",
    body: "نشست هماهنگی ملک فرشته ساعت ۱۶:۳۰ در اتاق مذاکره ۲ با حضور خریدار و مالک برگزار می‌شود.",
    time: "۴۰ دقیقه پیش",
    priority: "normal",
    read: false,
    category: "activity",
  },
  {
    id: "notif-4",
    type: "deal.milestone",
    title: "ارتقای مرحله معامله به پیش‌نویس",
    body: "معامله آپارتمان ۱۶۵ متری گلستان شمالی به فاز تنظیم پیش‌نویس مبایعه‌نامه ارتقا یافت.",
    time: "۲ ساعت پیش",
    priority: "normal",
    read: true,
    category: "deal",
  },
];

/* 1. Notification Inbox & Peek Mockup */
function NotificationInboxMockup() {
  const [view, setView] = React.useState<"peek" | "inbox">("peek");
  const [items, setItems] = React.useState<MockNotificationItem[]>(INITIAL_MOCK_NOTIFICATIONS);
  const [filter, setFilter] = React.useState<"all" | "unread">("all");

  const unreadCount = items.filter((i) => !i.read).length;

  const markAllAsRead = () => {
    setItems((prev) => prev.map((item) => ({ ...item, read: true })));
    toast.success("تمام اعلانات به عنوان خوانده‌شده علامت‌گذاری شدند.");
  };

  const toggleItemRead = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: !item.read } : item)),
    );
  };

  const displayedItems =
    filter === "unread" ? items.filter((i) => !i.read) : items;

  return (
    <div className="space-y-4">
      {/* Simulated Navbar Header with Peek Bell */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Building2Icon className="size-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-foreground">داشبورد هوشمند املاک</div>
            <div className="text-[10px] text-muted-foreground">پنل کاربری مشاوران و مدیران</div>
          </div>
        </div>

        {/* View Switcher Pills */}
        <div className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 p-1">
          <Button
            size="sm"
            variant={view === "peek" ? "default" : "ghost"}
            className="h-7 text-xs"
            onClick={() => setView("peek")}
          >
            <BellIcon className="ml-1.5 size-3.5" />
            منوی آبشاری هدر (Peek Menu)
          </Button>
          <Button
            size="sm"
            variant={view === "inbox" ? "default" : "ghost"}
            className="h-7 text-xs"
            onClick={() => setView("inbox")}
          >
            <InboxIcon className="ml-1.5 size-3.5" />
            صندوق کامل (/notifications)
          </Button>
        </div>

        {/* Interactive Bell Icon Demo Button */}
        <div className="relative">
          <Button
            variant="outline"
            size="icon"
            className="relative size-9 rounded-full border-primary/30"
            onClick={() => setView("peek")}
          >
            <BellIcon className="size-4 text-foreground" />
            {unreadCount > 0 && (
              <>
                <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow">
                  {toPersianDigits(unreadCount)}
                </span>
                <span className="absolute -top-1 -right-1 size-5 animate-ping rounded-full bg-rose-400 opacity-75" />
              </>
            )}
          </Button>
        </div>
      </div>

      {/* View 1: Peek Dropdown Simulation */}
      {view === "peek" && (
        <div className="mx-auto max-w-md rounded-2xl border border-border/80 bg-card p-4 shadow-xl ring-1 ring-border/50 space-y-3">
          <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-foreground">اعلانات اخیر</span>
              {unreadCount > 0 ? (
                <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px]">
                  {toPersianDigits(unreadCount)} خوانده‌نشده
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] text-muted-foreground">
                  همه خوانده شده
                </Badge>
              )}
            </div>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="h-6 text-[11px] text-primary hover:text-primary/80 px-2"
              >
                <CheckCheckIcon className="ml-1 size-3.5" />
                خواندن همه
              </Button>
            )}
          </div>

          {/* Items List */}
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                onClick={() => toggleItemRead(item.id)}
                className={cn(
                  "cursor-pointer rounded-xl border p-2.5 transition-all",
                  item.read
                    ? "border-border/40 bg-muted/20 opacity-75"
                    : "border-primary/30 bg-primary/5 hover:border-primary/50 shadow-sm",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {!item.read && (
                      <span className="size-2 rounded-full bg-rose-500 shrink-0" />
                    )}
                    <span className="font-semibold text-xs text-foreground">{item.title}</span>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[9px] shrink-0",
                      item.priority === "high"
                        ? "border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-500/10"
                        : "border-blue-500/30 text-blue-600 dark:text-blue-400 bg-blue-500/10",
                    )}
                  >
                    {item.priority === "high" ? "فوری" : "عادی"}
                  </Badge>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                  {item.body}
                </p>
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>{item.time}</span>
                  <span className="text-primary text-[10px] hover:underline">
                    {item.read ? "خوانده شد ✓" : "کلیک برای خواندن"}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <Button
            variant="outline"
            className="w-full text-xs h-8"
            onClick={() => setView("inbox")}
          >
            مشاهده تمام اعلانات در صندوق جامع
            <ArrowLeftIcon className="mr-1.5 size-3.5" />
          </Button>
        </div>
      )}

      {/* View 2: Full Inbox Page Simulation */}
      {view === "inbox" && (
        <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
            <div>
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <InboxIcon className="size-4 text-primary" />
                صندوق اعلانات پرسنل (صفحه اصلی)
              </h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                آرشیو کامل رویدادها، ارجاعات و هشدارهای امنیتی
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-border p-0.5 bg-muted/30">
                <Button
                  size="sm"
                  variant={filter === "all" ? "default" : "ghost"}
                  className="h-7 text-xs px-2.5"
                  onClick={() => setFilter("all")}
                >
                  همه ({toPersianDigits(items.length)})
                </Button>
                <Button
                  size="sm"
                  variant={filter === "unread" ? "default" : "ghost"}
                  className="h-7 text-xs px-2.5"
                  onClick={() => setFilter("unread")}
                >
                  خوانده‌نشده ({toPersianDigits(unreadCount)})
                </Button>
              </div>

              {unreadCount > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={markAllAsRead}
                >
                  <CheckCheckIcon className="ml-1 size-3.5" />
                  خواندن همه
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            {displayedItems.map((item) => (
              <div
                key={item.id}
                className={cn(
                  "flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3 transition-colors",
                  item.read
                    ? "border-border/50 bg-muted/10 opacity-80"
                    : "border-primary/40 bg-card shadow-sm hover:border-primary/60",
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "size-2 rounded-full shrink-0",
                        item.read ? "bg-muted-foreground/40" : "bg-primary animate-pulse",
                      )}
                    />
                    <span className="font-bold text-xs text-foreground">{item.title}</span>
                    <Badge variant="secondary" className="text-[10px] font-mono">
                      {item.type}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed pr-4">
                    {item.body}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pr-4 sm:pr-0">
                  <span className="text-[11px] text-muted-foreground">{item.time}</span>
                  <Button
                    size="sm"
                    variant={item.read ? "ghost" : "outline"}
                    className="h-7 text-[11px]"
                    onClick={() => toggleItemRead(item.id)}
                  >
                    {item.read ? "خوانده شد ✓" : "علامت خواندن"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* 2. Notification Types Matrix Mockup */
const NOTIF_TYPES_DETAILS = [
  {
    code: "lead.assigned",
    name: "ارجاع سرنخ جدید",
    category: "lead",
    priority: "high",
    desc: "محول شدن فوری مشتری یا خریدار جدید به مشاور توسط سیستم تطبیق یا مدیر.",
    action: "تماس تلفنی اولیه در کمتر از ۱۵ دقیقه و تنظیم اولین پیگیری.",
  },
  {
    code: "lead.sla_warning",
    name: "هشدار SLA پاسخ اول",
    category: "lead",
    priority: "high",
    desc: "نزدیک شدن به پایان مهلت استاندارد تماس اول (مثلاً ۱۰ دقیقه مانده به اتمام موعد).",
    action: "توقف کارهای فرعی و برقراری تماس سریع با خریدار قبل از سوختن سرنخ.",
  },
  {
    code: "lead.sla_breach",
    name: "نقض مهلت SLA",
    category: "lead",
    priority: "high",
    desc: "تخطی از سقف مجاز تماس و گزارش خودکار تاخیر مشاور به سرپرست یا مدیر رنج.",
    action: "پاسخ به مدیر رنج، ثبت علت تاخیر و تماس بی‌درنگ با متقاضی.",
  },
  {
    code: "deal.assigned",
    name: "ارجاع معامله به کارشناس",
    category: "deal",
    priority: "high",
    desc: "تعیین مشاور به عنوان کارشناس اصلی پرونده قرارداد یا فروش ملک.",
    action: "بررسی شناسنامه ملک و مدارک هویتی طرفین پیش از جلسه نشست.",
  },
  {
    code: "deal.collaborator_added",
    name: "همکاری در معامله",
    category: "deal",
    priority: "normal",
    desc: "افزوده شدن مشاور به عنوان همکار پرونده جهت شراکت و هماهنگی کمیسیون.",
    action: "هماهنگی با کارشناس اول پیرامون تقسیم وظایف مذاکره و بازدید.",
  },
  {
    code: "deal.milestone",
    name: "ارتقای مرحله معامله",
    category: "deal",
    priority: "normal",
    desc: "پیشرفت فاز معامله (پیش‌نویس، جلسه نشست، وصول چک بیعانه و عقد قرارداد).",
    action: "پیگیری تعهدات مالی و هماهنگی دفترخانه اسناد رسمی.",
  },
  {
    code: "activity.soon",
    name: "یادآوری قرار نزدیک",
    category: "activity",
    priority: "normal",
    desc: "یادآوری نشست حضوری، بازدید ملکی یا تماس کاری در ۲ ساعت آینده.",
    action: "مرور خلاصه سوابق مشتری با ابزار Pre-Call و حضور به‌موقع در آژانس.",
  },
  {
    code: "activity.overdue",
    name: "پیگیری سررسید گذشته",
    category: "activity",
    priority: "normal",
    desc: "گزارش تجمیعی فعالیت‌هایی که موعد انجام آن‌ها سپری شده است.",
    action: "تعیین تکلیف پیگیری‌های عقب‌افتاده در میزکار مشاور.",
  },
  {
    code: "property.status",
    name: "تغییر وضعیت فایل",
    category: "system",
    priority: "low",
    desc: "فروخته شدن ملک، اجاره رفتن یا تعلیق فایل توسط مالک یا سرپرست رنج.",
    action: "پیشگیری از پیشنهاد دادن فایل ناموجود به متقاضیان جدید.",
  },
  {
    code: "manager.kpi_brief",
    name: "بریف صبح KPI مدیر",
    category: "system",
    priority: "normal",
    desc: "خلاصه شاخص‌های فروش، لیدهای ورودی و اهداف ماهانه آژانس در آغاز روز.",
    action: "بررسی نقاط گلوگاه فروش در جلسه صبحگاهی مشاوران.",
  },
  {
    code: "sms.failed",
    name: "شکست ارسال پیامک",
    category: "system",
    priority: "high",
    desc: "خطای دلیوری پیامک تاییدیه‌ها یا مشخصات ملک به شماره موبایل مشتری.",
    action: "بررسی شماره موبایل مشتری و ارسال دستی پیام از طریق پیام‌رسان‌ها.",
  },
];

function NotificationTypesMatrixMockup() {
  const [activeCat, setActiveCat] = React.useState<"all" | "lead" | "deal" | "activity" | "system">("all");
  const [selectedCode, setSelectedCode] = React.useState<string>("lead.assigned");

  const filtered =
    activeCat === "all"
      ? NOTIF_TYPES_DETAILS
      : NOTIF_TYPES_DETAILS.filter((item) => item.category === activeCat);

  const selectedItem = NOTIF_TYPES_DETAILS.find((i) => i.code === selectedCode);

  return (
    <div className="space-y-4">
      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 pb-2.5">
        {[
          { id: "all", label: "همه رویدادها (۱۷)" },
          { id: "lead", label: "سرنخ‌ها و تقاضا" },
          { id: "deal", label: "معاملات و قرارداد" },
          { id: "activity", label: "فعالیت و قرارها" },
          { id: "system", label: "نظارتی و سیستم" },
        ].map((tab) => (
          <Button
            key={tab.id}
            size="sm"
            variant={activeCat === tab.id ? "default" : "outline"}
            className="h-7 text-xs"
            onClick={() => setActiveCat(tab.id as any)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Grid of Cards */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => {
          const isSelected = item.code === selectedCode;
          return (
            <div
              key={item.code}
              onClick={() => setSelectedCode(item.code)}
              className={cn(
                "cursor-pointer rounded-xl border p-3 transition-all space-y-1.5",
                isSelected
                  ? "border-primary bg-primary/5 shadow-md ring-2 ring-primary/20"
                  : "border-border/70 bg-card hover:border-primary/40",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-foreground">{item.name}</span>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[9px]",
                    item.priority === "high"
                      ? "border-rose-500/40 text-rose-600 dark:text-rose-400 bg-rose-500/10"
                      : item.priority === "normal"
                        ? "border-blue-500/40 text-blue-600 dark:text-blue-400 bg-blue-500/10"
                        : "border-muted-foreground/30 text-muted-foreground",
                  )}
                >
                  {item.priority === "high" ? "اولویت بالا" : item.priority === "normal" ? "عادی" : "کم‌اهمیت"}
                </Badge>
              </div>

              <div className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                {item.code}
              </div>

              <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                {item.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* Selected Card Deep Dive */}
      {selectedItem && (
        <div className="rounded-xl border border-primary/30 bg-card p-3.5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-primary flex items-center gap-1.5">
              <ZapIcon className="size-3.5" />
              راهنمای اقدام مشاور در رویداد «{selectedItem.name}»
            </span>
            <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
              {selectedItem.code}
            </span>
          </div>
          <div className="rounded-lg bg-primary/5 p-2.5 text-xs text-foreground leading-relaxed border border-primary/20">
            <strong>اقدام پیشنهادی: </strong>
            {selectedItem.action}
          </div>
        </div>
      )}
    </div>
  );
}

/* 3. Notification Channels Mockup (Preferences Form) */
interface ChannelPrefRow {
  code: string;
  name: string;
  channel: "in_app_push" | "in_app" | "off";
  category: string;
}

const INITIAL_CHANNEL_PREFS: ChannelPrefRow[] = [
  { code: "lead.assigned", name: "ارجاع سرنخ جدید", channel: "in_app_push", category: "سرنخ" },
  { code: "lead.sla_warning", name: "هشدار SLA پاسخ اول", channel: "in_app_push", category: "سرنخ" },
  { code: "deal.assigned", name: "ارجاع معامله به کارشناس", channel: "in_app_push", category: "معاملات" },
  { code: "activity.soon", name: "یادآوری قرار نزدیک", channel: "in_app_push", category: "فعالیت" },
  { code: "activity.overdue", name: "پیگیری سررسید گذشته", channel: "in_app", category: "فعالیت" },
  { code: "property.status", name: "تغییر وضعیت فایل", channel: "in_app", category: "فایل‌ها" },
  { code: "chat.message", name: "پیام‌های چت همکاران", channel: "in_app_push", category: "چت" },
];

function NotificationChannelsMockup() {
  const [prefs, setPrefs] = React.useState<ChannelPrefRow[]>(INITIAL_CHANNEL_PREFS);

  const updateChannel = (code: string, channel: "in_app_push" | "in_app" | "off") => {
    setPrefs((prev) =>
      prev.map((row) => (row.code === code ? { ...row, channel } : row)),
    );
    const label = channel === "in_app_push" ? "صندوق و پوش" : channel === "in_app" ? "فقط صندوق" : "خاموش";
    toast.success(`تنظیم اعلان برای «${prefs.find((p) => p.code === code)?.name}» به [${label}] تغییر یافت.`);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border/80 bg-card p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div>
            <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
              <SlidersHorizontalIcon className="size-4 text-primary" />
              ماتریس انتخاب کانال‌های اعلان (تنظیمات شخصی)
            </h4>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              برای هر رویداد، سطح توجه و نوع اعلان دلخواه خود را تعیین کنید.
            </p>
          </div>
          <Badge variant="outline" className="text-[10px]">
            ذخیره آنی در سرور
          </Badge>
        </div>

        {/* Rows */}
        <div className="space-y-2">
          {prefs.map((row) => (
            <div
              key={row.code}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-border/60 bg-muted/10 p-2.5"
            >
              <div className="space-y-0.5">
                <span className="font-semibold text-xs text-foreground">{row.name}</span>
                <span className="mr-2 font-mono text-[10px] text-muted-foreground" dir="ltr">
                  ({row.code})
                </span>
              </div>

              {/* 3 Channel Buttons */}
              <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border/50 self-start sm:self-auto">
                <Button
                  size="sm"
                  variant={row.channel === "in_app_push" ? "default" : "ghost"}
                  className="h-6 text-[10px] px-2"
                  onClick={() => updateChannel(row.code, "in_app_push")}
                >
                  <SmartphoneIcon className="ml-1 size-3" />
                  صندوق و پوش
                </Button>
                <Button
                  size="sm"
                  variant={row.channel === "in_app" ? "secondary" : "ghost"}
                  className="h-6 text-[10px] px-2"
                  onClick={() => updateChannel(row.code, "in_app")}
                >
                  <InboxIcon className="ml-1 size-3" />
                  فقط صندوق
                </Button>
                <Button
                  size="sm"
                  variant={row.channel === "off" ? "destructive" : "ghost"}
                  className="h-6 text-[10px] px-2"
                  onClick={() => updateChannel(row.code, "off")}
                >
                  <BellOffIcon className="ml-1 size-3" />
                  خاموش
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-900 dark:text-amber-200 flex items-start gap-2">
        <AlertTriangleIcon className="size-4 shrink-0 mt-0.5 text-amber-600" />
        <span>
          <strong>توصیه مشاوران برتر:</strong> اعلان‌های مربوط به «ارجاع سرنخ» و «هشدار SLA» هرگز نباید روی حالت «خاموش» قرار گیرند، زیرا تاخیر در تماس اولیه شانس قرارداد را از بین می‌برد.
        </span>
      </div>
    </div>
  );
}

/* 4. Notification Web Push Mockup */
function NotificationWebPushMockup() {
  const [pushEnabled, setPushEnabled] = React.useState(true);
  const [permission, setPermission] = React.useState<"granted" | "denied">("granted");

  const togglePermission = () => {
    if (permission === "granted") {
      setPermission("denied");
      setPushEnabled(false);
      toast.error("مجوز پوش توسط مرورگر مسدود (Blocked) شبیه‌سازی شد.");
    } else {
      setPermission("granted");
      setPushEnabled(true);
      toast.success("مجوز دسترسی صادر شد (Granted).");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* OS Notification Card Simulation */}
      <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-md space-y-3">
        <div className="flex items-center justify-between border-b border-border/60 pb-2">
          <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
            <LaptopIcon className="size-4 text-primary" />
            شبیه‌ساز اعلان دسکتاپ و موبایل (Web Push)
          </span>
          <Badge variant="secondary" className="text-[10px]">
            ویندوز / مک / اندروید
          </Badge>
        </div>

        {/* Floating Toast Mockup */}
        <div className="rounded-xl border-2 border-primary/30 bg-gradient-to-br from-card to-muted/30 p-3 shadow-lg space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <div className="flex size-5 items-center justify-center rounded bg-primary text-primary-foreground text-[10px] font-bold">
                املاک
              </div>
              <span className="font-bold text-xs text-foreground">سامانه هوشمند املاک</span>
            </div>
            <span className="text-[10px] text-muted-foreground">هم‌اکنون</span>
          </div>

          <div className="space-y-0.5 pr-2">
            <div className="font-semibold text-xs text-foreground flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-rose-500" />
              سرنخ جدید ارجاع شد (فوری)
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              متقاضی خرید آپارتمان ۱۸۰ متری پاسداران با بودجه ۲۴ میلیارد اختصاص یافت.
            </p>
          </div>

          <div className="flex items-center justify-end gap-1.5 pt-1">
            <Button size="sm" variant="ghost" className="h-6 text-[10px] px-2">
              بستن
            </Button>
            <Button size="sm" className="h-6 text-[10px] px-2.5">
              مشاهده و تماس فوری
            </Button>
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground leading-relaxed">
          این پنجره حتی در صورت بسته بودن تب سامانه، بر اساس پروتکل VAPID روی صفحه ظاهر می‌شود.
        </p>
      </div>

      {/* Browser Permission Manager */}
      <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-md space-y-3">
        <div className="flex items-center justify-between border-b border-border/60 pb-2">
          <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
            <RadioIcon className="size-4 text-primary" />
            وضعیت مجوز مرورگر (Notification Permission)
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={togglePermission}
            className="h-6 text-[10px] text-muted-foreground"
          >
            تغییر حالت تست
          </Button>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-2.5">
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-foreground">دریافت پوش در این دستگاه</div>
            <div className="text-[10px] text-muted-foreground">
              وضعیت فعلی:{" "}
              {permission === "granted" ? (
                <strong className="text-emerald-600">مجوز صادر شده (Granted)</strong>
              ) : (
                <strong className="text-rose-600">مسدود شده (Denied)</strong>
              )}
            </div>
          </div>
          <Switch
            checked={pushEnabled}
            onCheckedChange={(val) => {
              setPushEnabled(val);
              toast.info(val ? "پوش دستگاه روشن شد." : "پوش دستگاه خاموش شد.");
            }}
            disabled={permission === "denied"}
          />
        </div>

        {/* 3-Step Unlock Guide */}
        <div className="space-y-1.5 rounded-lg border border-border/50 bg-muted/10 p-2.5 text-xs">
          <span className="font-bold text-[11px] text-foreground flex items-center gap-1">
            <LockIcon className="size-3 text-primary" />
            راهنمای ۳ کلیکی رفع مسدودی (Blocked) در کروم:
          </span>
          <ol className="space-y-1 text-[11px] text-muted-foreground list-decimal pr-4">
            <li>روی آیکون قفل یا تنظیمات سایت در کنار نوار آدرس کلیک کنید.</li>
            <li>گزینه Notifications را از حالت Block به <strong>Allow</strong> تغییر دهید.</li>
            <li>صفحه سامانه را یک‌بار بازنشانی (Refresh) کنید.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

/* 5. Notification Quiet Hours Mockup */
const WEEKDAY_NAMES = [
  { day: 6, label: "شنبه" },
  { day: 0, label: "یکشنبه" },
  { day: 1, label: "دوشنبه" },
  { day: 2, label: "سه‌شنبه" },
  { day: 3, label: "چهارشنبه" },
  { day: 4, label: "پنجشنبه" },
  { day: 5, label: "جمعه" },
];

function NotificationQuietHoursMockup() {
  const [enabled, setEnabled] = React.useState(true);
  const [selectedDays, setSelectedDays] = React.useState<number[]>([4, 5]); // Thursday, Friday
  const [startTime, setStartTime] = React.useState("23:00");
  const [endTime, setEndTime] = React.useState("08:00");

  const toggleDay = (d: number) => {
    setSelectedDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d],
    );
  };

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-md space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <MoonIcon className="size-5" />
          </div>
          <div>
            <h4 className="font-bold text-xs text-foreground">ساعات سکوت و استراحت (Quiet Hours)</h4>
            <p className="text-[11px] text-muted-foreground">
              قطع موقت وب‌پوش‌ها در ساعات استراحت بدون پاک شدن پیام‌ها از صندوق
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground">
            {enabled ? "فعال" : "غیرفعال"}
          </span>
          <Switch
            checked={enabled}
            onCheckedChange={(val) => {
              setEnabled(val);
              toast.info(val ? "ساعات سکوت فعال شد." : "ساعات سکوت غیرفعال شد.");
            }}
          />
        </div>
      </div>

      {/* 24h Timeline Visualization */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>نمودار ۲۴ ساعته روز کاری:</span>
          <span>منطقه زمانی: تهران (IRST)</span>
        </div>
        <div className="relative h-6 w-full overflow-hidden rounded-lg border border-border/80 flex text-[10px] font-bold">
          <div className="w-[33%] bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center border-l border-indigo-500/30">
            ۰۰:۰۰ تا ۰۸:۰۰ (سکوت)
          </div>
          <div className="w-[58%] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center border-l border-emerald-500/30">
            ۰۸:۰۰ تا ۲۲:۰۰ (پوش فعال و بلادرنگ)
          </div>
          <div className="w-[9%] bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
            شبانه
          </div>
        </div>
      </div>

      {/* Time & Days Pickers */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Time Inputs */}
        <div className="space-y-1.5 rounded-xl border border-border/60 bg-muted/10 p-3">
          <span className="font-semibold text-xs text-foreground flex items-center gap-1.5">
            <ClockIcon className="size-3.5 text-primary" />
            بازه زمانی خاموشی پوش:
          </span>
          <div className="flex items-center gap-2 pt-1 text-xs">
            <span>از ساعت</span>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="rounded border border-border bg-card px-2 py-1 text-xs"
            />
            <span>تا ساعت</span>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="rounded border border-border bg-card px-2 py-1 text-xs"
            />
          </div>
        </div>

        {/* Days Pills */}
        <div className="space-y-1.5 rounded-xl border border-border/60 bg-muted/10 p-3">
          <span className="font-semibold text-xs text-foreground flex items-center gap-1.5">
            <CalendarDaysIcon className="size-3.5 text-primary" />
            روزهای اعمال ساعات سکوت:
          </span>
          <div className="flex flex-wrap gap-1 pt-1">
            {WEEKDAY_NAMES.map((d) => {
              const active = selectedDays.includes(d.day);
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => toggleDay(d.day)}
                  className={cn(
                    "rounded-md px-2 py-1 text-[11px] font-medium transition-colors border",
                    active
                      ? "border-indigo-500 bg-indigo-500/20 text-indigo-700 dark:text-indigo-300"
                      : "border-border/60 bg-card text-muted-foreground hover:bg-muted/40",
                  )}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-lg bg-muted/20 p-2.5 text-[11px] text-muted-foreground flex items-center gap-2">
        <CheckCircle2Icon className="size-4 text-emerald-600 shrink-0" />
        <span>
          در ساعات سکوت، هیچ داده‌ای از بین نمی‌رود؛ رکوردها در صندوق ذخیره شده و با شروع روز کاری آماده مرور هستند.
        </span>
      </div>
    </div>
  );
}

/* 6. Notification Role Presets Mockup */
const ROLE_PRESETS_DATA = {
  sales: {
    title: "مشاور فروش و جذب مشتری",
    lead: "صندوق و پوش (فوری)",
    sla: "صندوق و پوش (بحرانی)",
    activity: "صندوق و پوش",
    property: "فقط صندوق (آرشیو بی‌صدا)",
    reason: "در بخش فروش، سرعت عمل در کمتر از ۱۵ دقیقه سرنوشت‌ساز است؛ بنابراین پوش لید و SLA حیاتی است، اما تغییرات املاک برای عدم پراکندگی ذهن در صندوق می‌ماند.",
  },
  rent: {
    title: "مشاور رهن و اجاره",
    lead: "صندوق و پوش",
    sla: "صندوق و پوش",
    activity: "صندوق و پوش",
    property: "صندوق و پوش (فوری)",
    reason: "فایل‌های رهن و اجاره ظرف ۴۸ ساعت واگذار می‌شوند؛ لذا مشاور اجاره باید فوراً از وضعیت فایل مطلع شود تا ملکی که اجاره رفته را بیهوده بازدید نبرد.",
  },
  manager: {
    title: "مدیر رنج و سرپرست آژانس",
    lead: "فقط صندوق",
    sla: "صندوق و پوش (نقض SLA)",
    activity: "فقط صندوق",
    property: "فقط صندوق",
    reason: "مدیر به جای تک‌تک لیدها، باید روی نقض مهلت‌ها، معاملات لغو‌شده و خلاصه‌های صبحگاهی تمرکز کند تا دچار خستگی هشدار (Alert Fatigue) نشود.",
  },
};

function NotificationRolePresetsMockup() {
  const [selectedRole, setSelectedRole] = React.useState<"sales" | "rent" | "manager">("sales");
  const data = ROLE_PRESETS_DATA[selectedRole];

  return (
    <div className="space-y-4">
      {/* Role Picker Pills */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
        {[
          { id: "sales", label: "مشاور فروش و جذب" },
          { id: "rent", label: "مشاور رهن و اجاره" },
          { id: "manager", label: "مدیر رنج و سرپرست" },
        ].map((r) => (
          <Button
            key={r.id}
            size="sm"
            variant={selectedRole === r.id ? "default" : "outline"}
            className="h-7 text-xs"
            onClick={() => setSelectedRole(r.id as any)}
          >
            <UserCheckIcon className="ml-1.5 size-3.5" />
            {r.label}
          </Button>
        ))}
      </div>

      {/* Preset Card Display */}
      <div className="rounded-xl border border-border/80 bg-card p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-bold text-xs text-foreground">
            پروفایل پیشنهادی: {data.title}
          </span>
          <Badge className="bg-primary/10 text-primary text-[10px]">
            کانفیگ استاندارد سیستم
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
          <div className="rounded-lg border border-border/60 bg-muted/10 p-2 text-center space-y-1">
            <span className="text-[10px] text-muted-foreground">ارجاع سرنخ</span>
            <div className="font-bold text-xs text-primary">{data.lead}</div>
          </div>
          <div className="rounded-lg border border-border/60 bg-muted/10 p-2 text-center space-y-1">
            <span className="text-[10px] text-muted-foreground">هشدار SLA</span>
            <div className="font-bold text-xs text-rose-600 dark:text-rose-400">{data.sla}</div>
          </div>
          <div className="rounded-lg border border-border/60 bg-muted/10 p-2 text-center space-y-1">
            <span className="text-[10px] text-muted-foreground">قرارهای نزدیک</span>
            <div className="font-bold text-xs text-foreground">{data.activity}</div>
          </div>
          <div className="rounded-lg border border-border/60 bg-muted/10 p-2 text-center space-y-1">
            <span className="text-[10px] text-muted-foreground">وضعیت فایل‌ها</span>
            <div className="font-bold text-xs text-foreground">{data.property}</div>
          </div>
        </div>

        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs leading-relaxed text-foreground">
          <strong>چرا این چیدمان؟ </strong>
          {data.reason}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Smart Matching Article Mockups                                             */
/* -------------------------------------------------------------------------- */

interface MockMatchCandidate {
  id: string;
  code: string;
  title: string;
  district: string;
  priceToman: number;
  area: number;
  rooms: number;
  score: number;
  reasons: string[];
  cautions?: string[];
  hasImages: boolean;
  freshDays: number;
}

const MOCK_MATCH_CANDIDATES: MockMatchCandidate[] = [
  {
    id: "prop-1082",
    code: "P-1082",
    title: "آپارتمان ۱۸۵ متری ۳ خوابه نیاوران",
    district: "نیاوران (خیابان بوکان)",
    priceToman: 22_500_000_000,
    area: 185,
    rooms: 3,
    score: 94,
    reasons: [
      "تطابق کامل بودجه در فرعی دنج بوکان",
      "سالن پرده‌خور سرتاسری با نور مستقیم جنوب",
      "قیمت هر متر ۷٪ زیر فی عرف منطقه",
    ],
    cautions: ["واحد در طبقه اول روی لابی است"],
    hasImages: true,
    freshDays: 3,
  },
  {
    id: "prop-1094",
    code: "P-1094",
    title: "آپارتمان ۱۹۰ متری ۳ خوابه فرمانیه",
    district: "فرمانیه (خیابان سنبل)",
    priceToman: 24_200_000_000,
    area: 190,
    rooms: 3,
    score: 88,
    reasons: [
      "لوکیشن هم‌جوار نیاوران در دایره مترادف‌ها",
      "فول مشاعات آبی و لابی مجلل مبله",
      "تراس قابل چیدمان بدون مشرف",
    ],
    cautions: ["پارکینگ سندی دوم به صورت مزاحم است"],
    hasImages: true,
    freshDays: 6,
  },
  {
    id: "prop-0981",
    code: "P-0981",
    title: "آپارتمان ۱۷۰ متری ۳ خوابه پاسداران",
    district: "پاسداران (خیابان گلستان)",
    priceToman: 19_800_000_000,
    area: 170,
    rooms: 3,
    score: 76,
    reasons: [
      "قیمت استثنایی و پایین‌تر از سقف بودجه خریدار",
      "سند تک‌برگ شخصی آماده انتقال قطعی",
    ],
    cautions: ["خارج از محله اولویت‌دار خریدار (پاسداران به جای نیاوران)"],
    hasImages: false,
    freshDays: 18,
  },
];

/* 1. Matching Desk Mockup (Interactive Sheet simulation) */
function MatchingDeskMockup() {
  const [selectedIds, setSelectedIds] = React.useState<string[]>(["prop-1082", "prop-1094"]);
  const [isScanning, setIsScanning] = React.useState(false);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      toast.success("اسکن مجدد پایگاه داده تکمیل شد: ۳ فایل با تطابق بالا کشف گردید.");
    }, 700);
  };

  const handleSave = () => {
    toast.success(
      `${toPersianDigits(selectedIds.length)} فایل ملکی با موفقیت در پرونده لید ثبت و تایید شد.`,
    );
  };

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-md space-y-4">
      {/* Desk Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
              <SparklesIcon className="size-4 text-primary" />
              میز تطبیق هوشمند لید (Matching Desk)
            </h4>
            <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px]">
              موتور M0 + هوش مصنوعی M1
            </Badge>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            متقاضی: <strong>دکتر علیرضا رادمنش</strong> · بودجه: ۲۰ تا ۲۵ میلیارد · منطقه: نیاوران / فرمانیه · ۳ خواب
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs"
          onClick={handleScan}
          disabled={isScanning}
        >
          <RotateCcwIcon className={cn("ml-1 size-3.5", isScanning && "animate-spin")} />
          {isScanning ? "در حال اسکن..." : "اسکن مجدد فایل‌ها"}
        </Button>
      </div>

      {/* Candidate Property Cards */}
      <div className="space-y-2.5">
        {MOCK_MATCH_CANDIDATES.map((prop) => {
          const isSelected = selectedIds.includes(prop.id);
          return (
            <div
              key={prop.id}
              onClick={() => toggleSelect(prop.id)}
              className={cn(
                "cursor-pointer rounded-xl border p-3 transition-all space-y-2",
                isSelected
                  ? "border-primary/60 bg-primary/5 shadow-sm ring-1 ring-primary/20"
                  : "border-border/60 bg-card hover:border-primary/40",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => toggleSelect(prop.id)}
                    className="shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-foreground">{prop.title}</span>
                      <span className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                        {prop.code}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                      <span>{prop.district}</span>
                      <span>·</span>
                      <strong className="text-foreground">
                        {(prop.priceToman / 1_000_000_000).toFixed(1)} میلیارد تومان
                      </strong>
                      <span>·</span>
                      <span>{prop.area} متر ({toPersianDigits(prop.rooms)} خواب)</span>
                    </div>
                  </div>
                </div>

                <Badge
                  className={cn(
                    "text-[10px] shrink-0 font-bold",
                    prop.score >= 90
                      ? "bg-emerald-600 text-white"
                      : prop.score >= 80
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30",
                  )}
                >
                  {toPersianDigits(prop.score)}٪ انطباق
                </Badge>
              </div>

              {/* Reasons Tags */}
              <div className="flex flex-wrap items-center gap-1.5 pr-6">
                {prop.reasons.map((r, idx) => (
                  <span
                    key={idx}
                    className="rounded bg-muted/40 px-2 py-0.5 text-[10px] text-muted-foreground border border-border/50"
                  >
                    ✓ {r}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desk Action Sticky Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/20 p-2.5">
        <span className="text-xs text-muted-foreground">
          تعداد انتخاب:{" "}
          <strong className="text-foreground">{toPersianDigits(selectedIds.length)} فایل</strong> جهت معرفی به متقاضی
        </span>
        <Button size="sm" className="h-7 text-xs" onClick={handleSave}>
          <CheckIcon className="ml-1 size-3.5" />
          تایید انطباق و ذخیره در پرونده لید
        </Button>
      </div>
    </div>
  );
}

/* 2. Matching Calculator Mockup (Live Weight Simulator) */
function MatchingCalculatorMockup() {
  const [areaMatch, setAreaMatch] = React.useState<"exact" | "synonym" | "none">("exact");
  const [budgetMatch, setBudgetMatch] = React.useState<"exact" | "soft" | "none">("exact");
  const [typeMatch, setTypeMatch] = React.useState<"exact" | "none">("exact");
  const [roomsMatch, setRoomsMatch] = React.useState<"exact" | "none">("exact");
  const [hasImages, setHasImages] = React.useState(true);
  const [freshness, setFreshness] = React.useState<"fresh" | "normal" | "old">("fresh");

  // Calculate live score based on Backend/internal/match/scorer.go constants
  const areaScore = areaMatch === "exact" ? 30 : areaMatch === "synonym" ? 20 : 0;
  const budgetScore = budgetMatch === "exact" ? 25 : budgetMatch === "soft" ? 10 : 0;
  const typeScore = typeMatch === "exact" ? 20 : 0;
  const roomsScore = roomsMatch === "exact" ? 15 : 0;
  const imageScore = hasImages ? 5 : 0;
  const freshScore = freshness === "fresh" ? 5 : freshness === "normal" ? 2.5 : 0;

  const totalScore = Math.min(100, Math.round(areaScore + budgetScore + typeScore + roomsScore + imageScore + freshScore));

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-md space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div>
          <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
            <CalculatorIcon className="size-4 text-primary" />
            شبیه‌ساز زنده فرمول ۱۰۰ امتیازی تطابق
          </h4>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            وزن‌های متغیرها را تغییر دهید تا محاسبه زنده نمره دیتابیس را مشاهده کنید.
          </p>
        </div>

        {/* Live Score Dial */}
        <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5">
          <span className="text-xs text-muted-foreground">نمره تطابق نهایی:</span>
          <span className="text-lg font-black text-primary">
            {toPersianDigits(totalScore)}٪
          </span>
          <Badge
            className={cn(
              "text-[9px]",
              totalScore >= 85
                ? "bg-emerald-600 text-white"
                : totalScore >= 70
                  ? "bg-amber-600 text-white"
                  : "bg-muted-foreground text-white",
            )}
          >
            {totalScore >= 85 ? "تطابق طلایی" : totalScore >= 70 ? "تطابق خوب" : "تطابق ضعیف"}
          </Badge>
        </div>
      </div>

      {/* Variables Matrix Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
        {/* Area */}
        <div className="rounded-xl border border-border/60 bg-muted/10 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">۱. لوکیشن و محله</span>
            <Badge variant="outline" className="text-[10px]">{areaScore} از ۳۰</Badge>
          </div>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setAreaMatch("exact")}
              className={cn(
                "rounded px-2 py-1 text-right text-[11px] transition-colors",
                areaMatch === "exact" ? "bg-primary text-primary-foreground font-bold" : "bg-card text-muted-foreground hover:bg-muted/40",
              )}
            >
              تطابق دقیق محله (۳۰ نمره)
            </button>
            <button
              type="button"
              onClick={() => setAreaMatch("synonym")}
              className={cn(
                "rounded px-2 py-1 text-right text-[11px] transition-colors",
                areaMatch === "synonym" ? "bg-primary text-primary-foreground font-bold" : "bg-card text-muted-foreground hover:bg-muted/40",
              )}
            >
              محله مترادف هم‌جوار (۲۰ نمره)
            </button>
            <button
              type="button"
              onClick={() => setAreaMatch("none")}
              className={cn(
                "rounded px-2 py-1 text-right text-[11px] transition-colors",
                areaMatch === "none" ? "bg-primary text-primary-foreground font-bold" : "bg-card text-muted-foreground hover:bg-muted/40",
              )}
            >
              نامنطبق (۰ نمره)
            </button>
          </div>
        </div>

        {/* Budget */}
        <div className="rounded-xl border border-border/60 bg-muted/10 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">۲. قیمت و بودجه</span>
            <Badge variant="outline" className="text-[10px]">{budgetScore} از ۲۵</Badge>
          </div>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setBudgetMatch("exact")}
              className={cn(
                "rounded px-2 py-1 text-right text-[11px] transition-colors",
                budgetMatch === "exact" ? "bg-primary text-primary-foreground font-bold" : "bg-card text-muted-foreground hover:bg-muted/40",
              )}
            >
              دقیقاً داخل بازه بودجه (۲۵ نمره)
            </button>
            <button
              type="button"
              onClick={() => setBudgetMatch("soft")}
              className={cn(
                "rounded px-2 py-1 text-right text-[11px] transition-colors",
                budgetMatch === "soft" ? "bg-primary text-primary-foreground font-bold" : "bg-card text-muted-foreground hover:bg-muted/40",
              )}
            >
              حاشیه تلورانس ۱۵٪ (۱۰ نمره)
            </button>
            <button
              type="button"
              onClick={() => setBudgetMatch("none")}
              className={cn(
                "rounded px-2 py-1 text-right text-[11px] transition-colors",
                budgetMatch === "none" ? "bg-primary text-primary-foreground font-bold" : "bg-card text-muted-foreground hover:bg-muted/40",
              )}
            >
              خارج از بازه بودجه (۰ نمره)
            </button>
          </div>
        </div>

        {/* Property Type & Rooms */}
        <div className="rounded-xl border border-border/60 bg-muted/10 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">۳. تیپ، متراژ و خواب</span>
            <Badge variant="outline" className="text-[10px]">{typeScore + roomsScore} از ۳۵</Badge>
          </div>
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">تطابق نوع کاربری (۲۰)</span>
              <Switch
                checked={typeMatch === "exact"}
                onCheckedChange={(val) => setTypeMatch(val ? "exact" : "none")}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">تطابق متراژ و خواب (۱۵)</span>
              <Switch
                checked={roomsMatch === "exact"}
                onCheckedChange={(val) => setRoomsMatch(val ? "exact" : "none")}
              />
            </div>
          </div>
        </div>

        {/* Images & Freshness */}
        <div className="rounded-xl border border-border/60 bg-muted/10 p-3 space-y-2 sm:col-span-2 lg:col-span-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">۴. امتیازهای تکمیلی (عکس واقعی و تازگی فایل)</span>
            <Badge variant="outline" className="text-[10px]">{imageScore + freshScore} از ۱۰</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="flex items-center justify-between rounded-lg bg-card p-2 border border-border/50">
              <span className="text-[11px]">دارای آلبوم عکس کارشناسی (+۵ نمره)</span>
              <Switch checked={hasImages} onCheckedChange={setHasImages} />
            </div>

            <div className="flex items-center justify-between rounded-lg bg-card p-2 border border-border/50">
              <span className="text-[11px]">قدمت فایل:</span>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant={freshness === "fresh" ? "default" : "outline"}
                  className="h-6 text-[10px] px-2"
                  onClick={() => setFreshness("fresh")}
                >
                  زیر ۱۴ روز (۵)
                </Button>
                <Button
                  size="sm"
                  variant={freshness === "normal" ? "default" : "outline"}
                  className="h-6 text-[10px] px-2"
                  onClick={() => setFreshness("normal")}
                >
                  زیر ۶۰ روز (۲.۵)
                </Button>
                <Button
                  size="sm"
                  variant={freshness === "old" ? "default" : "outline"}
                  className="h-6 text-[10px] px-2"
                  onClick={() => setFreshness("old")}
                >
                  قدیمی (۰)
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* 3. Matching Synonyms Mockup (Tehran Area Graph) */
const SYNONYM_CLUSTERS = {
  saadatabad: {
    name: "سعادت‌آباد",
    district: "منطقه ۲ تهران",
    satellites: [
      "میدان کاج",
      "خیابان علامه (شمالی/جنوبی)",
      "صراف‌ها",
      "بلوار شهرداری",
      "بلوار ۲۴ متری",
      "خیابان مروارید",
      "دشت بهشت",
      "کوی فراز",
    ],
    note: "با جستجوی «سعادت‌آباد»، سیستم تمام ۸ معبر شاخص فوق را اسکن می‌کند تا فایل‌های ثبت‌شده با نام فرعی نیز در رادار قرار گیرند.",
  },
  niavaran: {
    name: "نیاوران",
    district: "منطقه ۱ تهران",
    satellites: [
      "خیابان بوکان",
      "خیابان مژده",
      "خیابان یاسر",
      "گلسنگ",
      "جماران",
      "مرجان",
      "کاخ نیاوران",
    ],
    note: "خریدار متقاضی نیاوران است، اما فایل با عنوان «خیابان یاسر» ثبت شده؛ شبکه مترادف‌ها این انطباق را بدون وقفه برقرار می‌سازد.",
  },
  farmanieh: {
    name: "فرمانیه",
    district: "منطقه ۱ تهران",
    satellites: [
      "سنبل",
      "کامرانیه شمالی",
      "دیباجی شمالی",
      "بلوار لواسانی",
      "فرمانیه شرقی",
      "عسگریان",
    ],
    note: "پوشش هم‌جوار میان فرمانیه و کامرانیه جهت جلوگیری از ریزش فرصت‌های لوکس شمیرانات.",
  },
};

function MatchingSynonymsMockup() {
  const [activeArea, setActiveArea] = React.useState<"saadatabad" | "niavaran" | "farmanieh">("saadatabad");
  const data = SYNONYM_CLUSTERS[activeArea];

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-md space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div>
          <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
            <MapPinIcon className="size-4 text-primary" />
            شبکه هوشمند مترادف محلات تهران (M2 Area Synonyms)
          </h4>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            اتصال خودکار خیابان‌ها، میادین و فرعی‌های وابسته به دایره جستجوی تقاضا
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: "saadatabad", label: "سعادت‌آباد" },
            { id: "niavaran", label: "نیاوران" },
            { id: "farmanieh", label: "فرمانیه" },
          ].map((item) => (
            <Button
              key={item.id}
              size="sm"
              variant={activeArea === item.id ? "default" : "outline"}
              className="h-7 text-xs"
              onClick={() => setActiveArea(item.id as any)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Graph Visualizer */}
      <div className="rounded-xl border border-border/60 bg-muted/10 p-4 space-y-4">
        {/* Central Hub */}
        <div className="mx-auto flex max-w-xs items-center justify-center gap-2 rounded-xl border-2 border-primary/50 bg-card p-3 shadow-md">
          <MapPinIcon className="size-5 text-primary" />
          <div className="text-right">
            <div className="font-bold text-sm text-foreground">{data.name}</div>
            <div className="text-[10px] text-muted-foreground">{data.district} (هسته مرکزی جستجو)</div>
          </div>
        </div>

        {/* Satellites Cluster */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {data.satellites.map((sat, idx) => (
            <Badge
              key={idx}
              variant="outline"
              className="border-primary/30 bg-primary/5 text-primary text-xs py-1 px-2.5"
            >
              ↔ {sat}
            </Badge>
          ))}
        </div>

        <div className="rounded-lg bg-card p-3 text-xs leading-relaxed text-muted-foreground border border-border/50">
          <strong className="text-foreground">رفتار هوشمند الگوریتم: </strong>
          {data.note}
        </div>
      </div>
    </div>
  );
}

/* 4. Matching AI Reasons Mockup (Reasons & Cautions) */
function MatchingAiReasonsMockup() {
  const [copied, setCopied] = React.useState(false);

  const copyPitch = () => {
    setCopied(true);
    toast.success("دیالوگ پیشنهادی هوش مصنوعی در حافظه کپی شد.");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-md space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div>
          <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
            <SparklesIcon className="size-4 text-primary" />
            تحلیل هوش مصنوعی: مزایای فروش در برابر هشدارهای کارشناسی
          </h4>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            تولید اختصاصی دلایل خرید و نکات احتیاط برای ملک P-1082 (خیابان بوکان)
          </p>
        </div>

        <Badge variant="outline" className="text-[10px] text-muted-foreground">
          پاسخ هوش مصنوعی در ۱.۲ ثانیه
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Reasons (Green / Positives) */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2Icon className="size-4" />
              نکات برجسته و مزایای تطابق (Reasons)
            </span>
            <Badge className="bg-emerald-600 text-white text-[9px]">جهت گفت‌وگو با خریدار</Badge>
          </div>

          <ul className="space-y-1.5 text-xs text-foreground leading-relaxed pr-1">
            <li className="flex items-start gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
              <span>قیمت هر متر ۷٪ زیر میانگین معاملات فصل در فرعی دنج بوکان.</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
              <span>سالن پرده‌خور سرتاسری با پنجره‌های قدی و نور مستقیم جنوب بدون اشراف.</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
              <span>سند تک‌برگ شخصی، آماده استعلام و بدون کوچک‌ترین ریشه اوقافی.</span>
            </li>
          </ul>

          <Button
            size="sm"
            variant="outline"
            className="w-full h-7 text-xs border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10"
            onClick={copyPitch}
          >
            <CopyIcon className="ml-1 size-3.5" />
            {copied ? "کپی شد ✓" : "کپی دیالوگ آماده برای واتساپ / تماس"}
          </Button>
        </div>

        {/* Cautions (Amber / Warnings) */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <AlertTriangleIcon className="size-4" />
              نکات احتیاط کارشناسی (Cautions)
            </span>
            <Badge className="bg-amber-600 text-white text-[9px]">صداقت با خریدار</Badge>
          </div>

          <ul className="space-y-1.5 text-xs text-foreground leading-relaxed pr-1">
            <li className="flex items-start gap-1.5">
              <span className="size-1.5 rounded-full bg-amber-600 mt-1.5 shrink-0" />
              <span>واحد در طبقه اول روی لابی واقع شده (احتمال صدای عبور و مرور در ساعات پرتردد).</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span className="size-1.5 rounded-full bg-amber-600 mt-1.5 shrink-0" />
              <span>پارکینگ سندی دوم به صورت مزاحم (پشت سر هم) ثبت شده است.</span>
            </li>
          </ul>

          <div className="rounded-lg bg-card/60 p-2.5 text-[11px] text-muted-foreground border border-amber-500/20 leading-relaxed">
            <strong>قانون اعتماد:</strong> بازگو کردن این دو نکته قبل از بازدید، باورپذیری شما را افزایش داده و مانع از شوکه شدن خریدار هنگام بازدید می‌شود.
          </div>
        </div>
      </div>
    </div>
  );
}

/* 5. Matching Near Misses Mockup (Diagnostics & Borderline Opportunities) */
function MatchingNearMissesMockup() {
  return (
    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-md space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div>
          <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
            <FolderSearchIcon className="size-4 text-amber-600" />
            پنل عیب‌یابی و فرصت‌های مرزی (Near Misses)
          </h4>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            وقتی تطابق ۱۰۰٪ یافت نمی‌شود، سیستم دلایل رد شدن را بررسی و فرصت‌های نزدیک را نجات می‌دهد.
          </p>
        </div>

        <Badge variant="outline" className="border-amber-500/30 text-amber-600 text-[10px]">
          تطابق سخت: صفر مورد
        </Badge>
      </div>

      {/* Reject Counts Diagnosis Bar */}
      <div className="rounded-xl border border-border/60 bg-muted/10 p-3 space-y-2">
        <span className="font-semibold text-xs text-foreground">کالبدشکافی دلایل رد فایل‌ها (Reject Counts):</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <div className="rounded-lg bg-card p-2 border border-border/50 text-center">
            <span className="text-[10px] text-muted-foreground">رد به دلیل سقف بودجه</span>
            <div className="font-bold text-xs text-rose-600">۱۲ فایل (اختلاف کمتر از ۵٪)</div>
          </div>
          <div className="rounded-lg bg-card p-2 border border-border/50 text-center">
            <span className="text-[10px] text-muted-foreground">رد به دلیل کمبود متراژ</span>
            <div className="font-bold text-xs text-amber-600">۸ فایل (اختلاف کمتر از ۱۰ متر)</div>
          </div>
          <div className="rounded-lg bg-card p-2 border border-border/50 text-center">
            <span className="text-[10px] text-muted-foreground">رد به دلیل تعداد خواب</span>
            <div className="font-bold text-xs text-muted-foreground">۵ فایل (۲ خوابه به جای ۳ خواب)</div>
          </div>
        </div>
      </div>

      {/* Near Miss Opportunities */}
      <div className="space-y-2">
        <span className="font-semibold text-xs text-foreground">
          فایل‌های بسیار نزدیک که با اندکی انعطاف خریدار قابل معامله هستند:
        </span>

        <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-foreground">
              آپارتمان ۱۹۵ متری ۳ خواب نیاوران (خیابان مژده)
            </span>
            <Badge className="bg-amber-600 text-white text-[10px]">فقط ۵٪ بالاتر از بودجه</Badge>
          </div>
          <div className="text-[11px] text-muted-foreground flex justify-between">
            <span>قیمت: ۲۶ میلیارد (بودجه خریدار: ۲۵ میلیارد)</span>
            <strong className="text-emerald-700 dark:text-emerald-400">راهکار مشاور: اخذ ۱ میلیارد تخفیف پای قرارداد</strong>
          </div>
          <p className="text-[10px] text-muted-foreground">
            فروشنده پول لازم است و طبق یادداشت کارشناس، تخفیف قابل توجهی برای خریدار نقد قائل می‌شود.
          </p>
        </div>

        <div className="rounded-xl border border-blue-500/40 bg-blue-500/5 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-foreground">
              آپارتمان ۱۸۰ متری ۳ خواب پاسداران (دروس)
            </span>
            <Badge className="bg-blue-600 text-white text-[10px]">قیمت کاملاً منطبق</Badge>
          </div>
          <div className="text-[11px] text-muted-foreground flex justify-between">
            <span>قیمت: ۲۳ میلیارد · فول بازسازی</span>
            <strong className="text-blue-700 dark:text-blue-400">راهکار مشاور: پیشنهاد محله مجاور به خریدار</strong>
          </div>
          <p className="text-[10px] text-muted-foreground">
            اگر خریدار روی نیاوران تعصب ندارد، این فایل در دروس با ۲ میلیارد زیر قیمت گزینه‌ای ایده‌آل است.
          </p>
        </div>
      </div>
    </div>
  );
}




