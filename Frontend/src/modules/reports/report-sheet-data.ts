import {
  ACTIVITY_TYPE_LABELS,
  DEAL_TYPE_LABELS,
  LEAD_STAGE_LABELS,
} from "@/constants";
import { formatJalaliLong } from "@/lib/jalali";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
} from "@/components/analytics/lib/chart-format";
import {
  ActivityType,
  DealType,
  FollowUpStatus,
  type KpiResponse,
  type User,
} from "@/types";

export type ReportSheetBar = {
  label: string;
  value: number;
};

export type ReportSheetRow = {
  label: string;
  value: string;
  note?: string;
};

export type ReportSheetConsultant = {
  name: string;
  deals: number;
  activities: number;
};

export type ReportSheetModel = {
  rangeLabel: string;
  periodLabel: string;
  scopeLabel: string;
  estimated: boolean;
  activities: ReportSheetBar[];
  deals: ReportSheetBar[];
  funnel: ReportSheetBar[];
  funnelCohort: string;
  rates: ReportSheetRow[];
  cycleEstimated: boolean;
  summary: ReportSheetRow[];
  consultants: ReportSheetConsultant[];
};

const DEAL_TYPES = [
  DealType.SALE,
  DealType.PRE_SALE,
  DealType.RENT,
  DealType.PARTICIPATION,
] as const;

const FUNNEL_STAGES = [
  FollowUpStatus.NEW,
  FollowUpStatus.CONTACTED,
  FollowUpStatus.INTERESTED,
  FollowUpStatus.NEGOTIATION,
  FollowUpStatus.CLOSED,
  FollowUpStatus.LOST,
] as const;

const DROP_OFF_ROWS: { key: string; label: string }[] = [
  { key: "NEW_TO_CONTACTED", label: "افت جدید ← تماس" },
  { key: "CONTACTED_TO_INTERESTED", label: "افت تماس ← علاقه‌مند" },
  { key: "INTERESTED_TO_NEGOTIATION", label: "افت علاقه‌مند ← مذاکره" },
];

function formatCalendarDays(value?: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} روز`;
}

function formatRate(rate: number | undefined): string {
  return formatPercent((rate ?? 0) * 100);
}

function formatMinutes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "—";
  if (value < 60) return `${formatNumber(Math.round(value))} دقیقه`;
  const hours = value / 60;
  return `${hours.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} ساعت کاری`;
}

function closedTotals(kpi: KpiResponse) {
  const byType = kpi.closedDeals.byType ?? {};
  let count = 0;
  let volume = 0;
  let participationCount = 0;
  let participationVolume = 0;
  for (const [type, row] of Object.entries(byType)) {
    if (type === DealType.PARTICIPATION) {
      participationCount += row.count;
      participationVolume += row.volumeRial;
      continue;
    }
    count += row.count;
    volume += row.volumeRial;
  }
  return { count, volume, participationCount, participationVolume };
}

function consultantRows(kpi: KpiResponse, users: User[]): ReportSheetConsultant[] {
  if (kpi.scope !== "org") return [];
  const names = new Map(users.map((user) => [user.id, user.name.trim() || "کارشناس"]));
  const deals = new Map<string, number>();
  for (const row of kpi.closedDeals.byConsultant ?? []) {
    if (row.type === DealType.PARTICIPATION) continue;
    deals.set(row.consultantId, (deals.get(row.consultantId) ?? 0) + row.count);
  }
  const calls = new Map<string, number>();
  for (const row of kpi.activitiesByConsultant ?? []) {
    calls.set(row.consultantId, (calls.get(row.consultantId) ?? 0) + row.count);
  }
  const used = new Map<string, number>();
  return [...new Set([...deals.keys(), ...calls.keys()])].map((id) => {
    const base = names.get(id) || "کارشناس";
    const n = (used.get(base) ?? 0) + 1;
    used.set(base, n);
    return {
      name: n === 1 ? base : `${base} ${n.toLocaleString("fa-IR")}`,
      deals: deals.get(id) ?? 0,
      activities: calls.get(id) ?? 0,
    };
  });
}

export function buildReportSheetModel(
  kpi: KpiResponse,
  options: {
    rangeLabel: string;
    scopeLabel: string;
    users: User[];
  },
): ReportSheetModel {
  const totals = closedTotals(kpi);
  const activityTotal = (kpi.activitiesByType ?? []).reduce(
    (acc, row) => acc + (row.count ?? 0),
    0,
  );
  const from = formatJalaliLong(kpi.from);
  const to = formatJalaliLong(kpi.to);
  const summary: ReportSheetRow[] = [
    { label: "فعالیت‌های تکمیل‌شده", value: formatNumber(activityTotal) },
    { label: "فایل ثبت‌شده", value: formatNumber(kpi.propertiesRegistered.count ?? 0) },
    { label: "معاملات بسته‌شده (بدون مشارکت)", value: formatNumber(totals.count) },
    { label: "حجم فروش / اجاره", value: formatCurrency(totals.volume) },
    {
      label: "مشارکت (جدا)",
      value: `${formatNumber(totals.participationCount)} / ${formatCurrency(totals.participationVolume)}`,
    },
    { label: "میانه زمان پاسخ", value: formatMinutes(kpi.responseTime.medianMinutes ?? 0) },
    { label: "سهم پاسخ به‌موقع", value: formatRate(kpi.responseTime.onTimeRate) },
    { label: "نرخ بازدید", value: formatRate(kpi.conversion.visitRate) },
    { label: "نرخ معامله", value: formatRate(kpi.conversion.dealRate) },
    { label: "نرخ بازدید ← معامله", value: formatRate(kpi.conversion.visitToDealRate) },
    { label: "بسته از کوهورت (قیف)", value: formatRate(kpi.funnel?.closedFromCohort) },
    { label: "از دست‌رفته از کوهورت", value: formatRate(kpi.funnel?.lostFromCohort) },
    { label: "میانه چرخه لید", value: formatCalendarDays(kpi.cycle?.leadDaysMedian) },
    { label: "میانه تأخیر بازدید", value: formatCalendarDays(kpi.cycle?.visitLagDaysMedian) },
    { label: "میانه چرخه معامله", value: formatCalendarDays(kpi.cycle?.dealDaysMedian) },
    {
      label: "تأخیر توافق",
      value: formatCalendarDays(kpi.cycle?.agreeLagDaysMedian),
      note: "از ایجاد تا توافق",
    },
    {
      label: "بستن پس از توافق",
      value: formatCalendarDays(kpi.cycle?.closeAfterAgreeDaysMedian),
      note: "از توافق تا بستن",
    },
    { label: "پیگیری به‌موقع", value: formatRate(kpi.followUpOnTime?.onTimeRate) },
    {
      label: "خارج‌شده بدون تکمیل",
      value: formatNumber(kpi.followUpOnTime?.excludedIncomplete ?? 0),
      note: "تکمیل‌شده بدون ثبت زمان تکمیل",
    },
  ];

  return {
    rangeLabel: options.rangeLabel,
    periodLabel: from === to ? from : `${from}  تا  ${to}`,
    scopeLabel: options.scopeLabel,
    estimated: kpi.estimated,
    activities: (kpi.activitiesByType ?? []).map((row) => ({
      label: ACTIVITY_TYPE_LABELS[row.type as ActivityType] ?? row.type,
      value: row.count,
    })),
    deals: DEAL_TYPES.filter((type) => type !== DealType.PARTICIPATION).map((type) => ({
      label: DEAL_TYPE_LABELS[type] ?? type,
      value: kpi.closedDeals.byType?.[type]?.count ?? 0,
    })),
    funnel: FUNNEL_STAGES.map((stage) => ({
      label: LEAD_STAGE_LABELS[stage] ?? stage,
      value: kpi.funnel?.entered?.[stage] ?? 0,
    })),
    funnelCohort: `${formatNumber(kpi.funnel?.cohortSize ?? 0)} لید در کوهورت`,
    rates: [
      ...DROP_OFF_ROWS.map((row) => ({
        label: row.label,
        value: kpi.funnel?.dropOff?.[row.key] == null ? "—" : formatRate(kpi.funnel?.dropOff?.[row.key]),
      })),
      { label: "بسته از مذاکره", value: formatRate(kpi.funnel?.closedFromNegotiation) },
      { label: "از دست‌رفته از مذاکره", value: formatRate(kpi.funnel?.lostFromNegotiation) },
      { label: "هنوز باز از مذاکره", value: formatRate(kpi.funnel?.openFromNegotiation) },
    ],
    cycleEstimated: Boolean(kpi.cycle?.estimated),
    summary,
    consultants: consultantRows(kpi, options.users),
  };
}
