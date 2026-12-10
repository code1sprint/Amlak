"use client";

/**
 * AMLAK CRM — Reports / KPI v1 + v2
 * Server-aggregated metrics. Date range is applied as from/to.
 */
import * as React from "react";
import {
  Building2Icon,
  CalendarCheckIcon,
  ClockIcon,
  FileDownIcon,
  FileTextIcon,
  FilterIcon,
  HandshakeIcon,
  HourglassIcon,
  PercentIcon,
  PhoneIcon,
  PrinterIcon,
  TableIcon,
  TimerIcon,
  WalletIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  ACTIVITY_TYPE_LABELS,
  DEAL_TYPE_LABELS,
  LEAD_STAGE_LABELS,
} from "@/constants";
import {
  ActivityType,
  DealType,
  FollowUpStatus,
  PermissionAction,
  PermissionModule,
  type KpiResponse,
} from "@/types";
import { canViewOrgReports, isCrmManagerRole } from "@/lib/crm-access";
import { getKpi } from "@/services/kpi-service";
import * as notify from "@/services/notification-service";
import type { StaffNotification } from "@/services/notification-service";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import { PageHeader, type Breadcrumb } from "@/components/shared";
import {
  AnalyticsSection,
  BarChart,
  ChartFilters,
  DonutChart,
  MetricCard,
  MetricCardSkeleton,
} from "@/components/analytics";
import type { ChartColor } from "@/components/analytics/types/analytics";
import {
  formatCompact,
  formatCurrency,
  formatNumber,
  formatPercent,
} from "@/components/analytics/lib/chart-format";
import {
  REPORT_DATE_RANGES,
  reportRangeBounds,
} from "@/modules/reports/report-range";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SelectField } from "@/components/ui/select-field";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PALETTE: ChartColor[] = ["blue", "violet", "emerald", "amber", "rose", "cyan"];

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

function activityLabel(type: string): string {
  return ACTIVITY_TYPE_LABELS[type as ActivityType] ?? type;
}

function dealLabel(type: string): string {
  return DEAL_TYPE_LABELS[type as DealType] ?? type;
}

function formatCalendarDays(value?: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} روز`;
}

function formatRate(rate: number | undefined): string {
  return formatPercent((rate ?? 0) * 100);
}

function formatMinutes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "—";
  if (value < 60) {
    return `${formatNumber(Math.round(value))} دقیقه`;
  }
  const hours = value / 60;
  return `${hours.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} ساعت کاری`;
}

function sumCounts(rows: { count: number }[] | undefined): number {
  return (rows ?? []).reduce((acc, row) => acc + (row.count ?? 0), 0);
}

function closedTotals(kpi: KpiResponse | null) {
  const byType = kpi?.closedDeals.byType ?? {};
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

export default function ReportsPage() {
  const [dateRange, setDateRange] = React.useState("month");
  const [consultantId, setConsultantId] = React.useState("all");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [kpi, setKpi] = React.useState<KpiResponse | null>(null);
  const [kpiBrief, setKpiBrief] = React.useState<StaffNotification | null>(null);

  const currentUser = useUserStore((s) => s.currentUser);
  const users = useUserStore((s) => s.assignees);
  const fetchUsers = useUserStore((s) => s.fetchAssignees);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const isManager = isCrmManagerRole(currentUser?.role);
  const canViewOrg = canViewOrgReports(
    currentUser?.role,
    hasPermission(PermissionModule.REPORTS, PermissionAction.VIEW_ORG),
  );

  React.useEffect(() => {
    if (canViewOrg) void fetchUsers();
  }, [canViewOrg, fetchUsers]);

  React.useEffect(() => {
    if (!isManager) {
      setKpiBrief(null);
      return;
    }
    let active = true;
    notify
      .listNotifications(1, 30)
      .then((res) => {
        if (!active) return;
        const row = (res.data ?? []).find(
          (n) => n.type === "manager.kpi_brief" && Boolean(n.body?.trim()),
        );
        setKpiBrief(row ?? null);
        if (row && !row.readAt) {
          void notify.markNotificationRead(row.id).catch(() => {});
        }
      })
      .catch(() => {
        if (active) setKpiBrief(null);
      });
    return () => {
      active = false;
    };
  }, [isManager]);

  React.useEffect(() => {
    let active = true;
    const { from, to } = reportRangeBounds(dateRange);
    setLoading(true);
    setError(null);
    getKpi({
      from,
      to,
      consultantId: canViewOrg && consultantId !== "all" ? consultantId : undefined,
    })
      .then((res) => {
        if (!active) return;
        setKpi(res);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setKpi(null);
        setError(err instanceof Error ? err.message : "بارگذاری گزارش ناموفق بود");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dateRange, consultantId, canViewOrg]);

  function openReportSheet() {
    const params = new URLSearchParams({ range: dateRange });
    if (canViewOrg && consultantId !== "all") params.set("consultant", consultantId);
    window.open(`/reports/sheet?${params.toString()}`, "_blank", "noopener,noreferrer");
  }

  function handleExport(type: "pdf" | "excel" | "print") {
    if (type === "pdf" || type === "print") {
      openReportSheet();
      return;
    }
    toast.message("خروجی آماده نیست", {
      description: "خروجی Excel در نسخه ۱ گزارش‌ها فعال نشده است.",
    });
  }

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "گزارش‌ها" },
  ];

  const totals = closedTotals(kpi);
  const activityTotal = sumCounts(kpi?.activitiesByType);
  const showOrg = canViewOrg && kpi?.scope === "org";

  const activityChartData = React.useMemo(
    () =>
      (kpi?.activitiesByType ?? []).map((row) => ({
        name: activityLabel(row.type),
        value: row.count,
      })),
    [kpi],
  );
  const activityColors = activityChartData.map((_, i) => PALETTE[i % PALETTE.length]);

  const dealTypeData = React.useMemo(
    () =>
      DEAL_TYPES.map((type) => ({
        name: dealLabel(type),
        value: kpi?.closedDeals.byType?.[type]?.count ?? 0,
      })),
    [kpi],
  );
  const dealTypeColors = DEAL_TYPES.map((_, i) => PALETTE[i % PALETTE.length]);

  const funnelChartData = React.useMemo(
    () =>
      FUNNEL_STAGES.map((stage) => ({
        name: LEAD_STAGE_LABELS[stage] ?? stage,
        value: kpi?.funnel?.entered?.[stage] ?? 0,
      })),
    [kpi],
  );

  const consultantChartData = React.useMemo(() => {
    if (!showOrg) return [];
    const names = new Map(
      users.map((u) => [u.id, (u.name.split(/\s+/)[0] || u.name).trim()]),
    );
    const deals = new Map<string, number>();
    for (const row of kpi?.closedDeals.byConsultant ?? []) {
      if (row.type === DealType.PARTICIPATION) continue;
      deals.set(row.consultantId, (deals.get(row.consultantId) ?? 0) + row.count);
    }
    const calls = new Map<string, number>();
    for (const row of kpi?.activitiesByConsultant ?? []) {
      calls.set(row.consultantId, (calls.get(row.consultantId) ?? 0) + row.count);
    }
    const ids = new Set([...deals.keys(), ...calls.keys()]);
    const used = new Map<string, number>();
    return [...ids].map((id) => {
      const base = names.get(id) || "کارشناس";
      const n = (used.get(base) ?? 0) + 1;
      used.set(base, n);
      return {
        name: n === 1 ? base : `${base} ${n.toLocaleString("fa-IR")}`,
        deals: deals.get(id) ?? 0,
        activities: calls.get(id) ?? 0,
      };
    });
  }, [showOrg, users, kpi]);

  const reportRows = [
    { metric: "فعالیت‌های تکمیل‌شده", value: formatNumber(activityTotal) },
    { metric: "فایل ثبت‌شده", value: formatNumber(kpi?.propertiesRegistered.count ?? 0) },
    { metric: "معاملات بسته‌شده (بدون مشارکت)", value: formatNumber(totals.count) },
    { metric: "حجم فروش / اجاره", value: formatCurrency(totals.volume) },
    { metric: "مشارکت (جدا)", value: `${formatNumber(totals.participationCount)} / ${formatCurrency(totals.participationVolume)}` },
    { metric: "میانه زمان پاسخ", value: formatMinutes(kpi?.responseTime.medianMinutes ?? 0) },
    {
      metric: "سهم پاسخ به‌موقع",
      value: formatPercent((kpi?.responseTime.onTimeRate ?? 0) * 100),
    },
    { metric: "نرخ بازدید", value: formatPercent((kpi?.conversion.visitRate ?? 0) * 100) },
    { metric: "نرخ معامله", value: formatPercent((kpi?.conversion.dealRate ?? 0) * 100) },
    {
      metric: "نرخ بازدید ← معامله",
      value: formatPercent((kpi?.conversion.visitToDealRate ?? 0) * 100),
    },
    { metric: "بسته از کوهورت (قیف)", value: formatRate(kpi?.funnel?.closedFromCohort) },
    { metric: "از دست‌رفته از کوهورت", value: formatRate(kpi?.funnel?.lostFromCohort) },
    { metric: "میانه چرخه لید", value: formatCalendarDays(kpi?.cycle?.leadDaysMedian) },
    { metric: "میانه تأخیر بازدید", value: formatCalendarDays(kpi?.cycle?.visitLagDaysMedian) },
    { metric: "میانه چرخه معامله", value: formatCalendarDays(kpi?.cycle?.dealDaysMedian) },
    {
      metric: "پیگیری به‌موقع",
      value: formatRate(kpi?.followUpOnTime?.onTimeRate),
    },
  ];

  const exportActions = (
    <>
      <Button variant="outline" size="sm" onClick={() => handleExport("pdf")}>
        <FileTextIcon className="size-4" /> PDF
      </Button>
      <Button variant="outline" size="sm" onClick={() => handleExport("excel")}>
        <FileDownIcon className="size-4" /> Excel
      </Button>
      <Button variant="outline" size="sm" onClick={() => handleExport("print")}>
        <PrinterIcon className="size-4" /> چاپ
      </Button>
    </>
  );

  const consultantOptions = [
    { value: "all", label: "همه کارشناسان" },
    ...users.map((u) => ({ value: u.id, label: u.name })),
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="گزارش‌ها و تحلیل داده‌ها"
        description="شاخص‌های کلیدی نسخه ۱ و ۲ بر اساس aggregation سمت سرور و بازهٔ انتخاب‌شده."
        breadcrumbs={breadcrumbs}
        actions={<div className="flex flex-wrap gap-2">{exportActions}</div>}
      />

      {kpiBrief?.body?.trim() ? (
        <div
          dir="rtl"
          className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 sm:px-5 sm:py-4"
        >
          <p className="text-sm font-medium text-foreground">
            {kpiBrief.title || "بریف صبح KPI"}
          </p>
          <p className="mt-1.5 text-sm leading-7 text-foreground/85 whitespace-normal break-words">
            {kpiBrief.body}
          </p>
        </div>
      ) : null}

      <ChartFilters
        filters={[
          {
            id: "date-range",
            label: "بازه:",
            control: (
              <SelectField
                value={dateRange}
                onValueChange={setDateRange}
                triggerClassName="w-full sm:w-[170px] md:h-9"
                options={REPORT_DATE_RANGES.map((r) => ({ value: r.value, label: r.label }))}
              />
            ),
          },
          ...(canViewOrg
            ? [
                {
                  id: "consultant",
                  label: "کارشناس:",
                  control: (
                    <SelectField
                      value={consultantId}
                      onValueChange={setConsultantId}
                      triggerClassName="w-full sm:w-[180px] md:h-9"
                      options={consultantOptions}
                    />
                  ),
                },
              ]
            : []),
        ]}
      />

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {kpi?.estimated ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
          بخشی از اعداد این بازه تخمینی است (بک‌فیل تاریخی فیلدهای لید).
        </div>
      ) : null}

      <AnalyticsSection
        title="شاخص‌های کلیدی عملکرد"
        description="معاملات، فایل، تبدیل و پاسخ به‌موقع در بازهٔ انتخاب‌شده"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {loading ? (
            <>
              <MetricCardSkeleton emphasis="primary" />
              <MetricCardSkeleton />
              <MetricCardSkeleton />
              <MetricCardSkeleton />
            </>
          ) : (
            <>
              <MetricCard
                title="معاملات بسته‌شده"
                value={formatNumber(totals.count)}
                icon={HandshakeIcon}
                color="emerald"
                comparison={formatCurrency(totals.volume)}
                emphasis="primary"
              />
              <MetricCard
                title="فایل ثبت‌شده"
                value={formatCompact(kpi?.propertiesRegistered.count ?? 0)}
                icon={Building2Icon}
                color="violet"
                comparison="بدون پیش‌نویس"
              />
              <MetricCard
                title="نرخ تبدیل لید"
                value={formatPercent((kpi?.conversion.dealRate ?? 0) * 100)}
                icon={PercentIcon}
                color="amber"
                comparison={`${formatNumber(kpi?.conversion.cohortSize ?? 0)} لید در کوهورت`}
              />
              <MetricCard
                title="پاسخ به‌موقع"
                value={formatPercent((kpi?.responseTime.onTimeRate ?? 0) * 100)}
                icon={ClockIcon}
                color="blue"
                comparison={`میانه ${formatMinutes(kpi?.responseTime.medianMinutes ?? 0)}`}
              />
            </>
          )}
        </div>
      </AnalyticsSection>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BarChart
            title="فعالیت‌های تکمیل‌شده"
            subtitle="بر اساس نوع فعالیت در بازهٔ انتخاب‌شده"
            data={
              activityChartData.length > 0
                ? activityChartData
                : [{ name: "بدون داده", value: 0 }]
            }
            index="name"
            series={[{ key: "value", label: "تعداد", color: "blue" }]}
            yAxisLabel="تعداد"
            colors={activityColors}
            height="h-[320px]"
            showLegend={false}
          />
        </div>
        <DonutChart
          title="معاملات بر اساس نوع"
          subtitle="تعداد بسته‌شده — مشارکت جدا نمایش داده می‌شود"
          data={dealTypeData}
          colors={dealTypeColors}
          centerLabel="معاملات"
          height="h-[320px]"
        />
      </div>

      <AnalyticsSection
        title="قیف و افت مرحله"
        description="کوهورت لیدهای ایجادشده در بازه — ورود واقعی به هر مرحله؛ پرش مراحل میانی را واردشده حساب نمی‌کند"
      >
        {kpi?.funnel?.estimated ? (
          <div className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-2 text-xs text-amber-800 dark:text-amber-200">
            بخشی از تاریخچهٔ مرحله تخمینی است (بک‌فیل لیدهای بدون تاریخچه).
          </div>
        ) : null}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <BarChart
              title="ورود به مرحله"
              subtitle={`${formatNumber(kpi?.funnel?.cohortSize ?? 0)} لید در کوهورت`}
              data={
                funnelChartData.some((row) => row.value > 0)
                  ? funnelChartData
                  : [{ name: "بدون داده", value: 0 }]
              }
              index="name"
              series={[{ key: "value", label: "ورود", color: "violet" }]}
              yAxisLabel="تعداد"
              height="h-[320px]"
              showLegend={false}
            />
          </div>
          <Card className="overflow-hidden rounded-2xl border-border/60 p-0">
            <div className="divide-y divide-border/50 md:hidden">
              {DROP_OFF_ROWS.map((row) => {
                const rate = kpi?.funnel?.dropOff?.[row.key];
                return (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <span className="font-medium text-foreground">{row.label}</span>
                    <span className="font-semibold tabular-nums">
                      {rate == null ? "—" : formatRate(rate)}
                    </span>
                  </div>
                );
              })}
              {[
                { label: "بسته از کوهورت", value: formatRate(kpi?.funnel?.closedFromCohort) },
                { label: "از دست‌رفته از کوهورت", value: formatRate(kpi?.funnel?.lostFromCohort) },
                { label: "بسته از مذاکره", value: formatRate(kpi?.funnel?.closedFromNegotiation) },
                { label: "از دست‌رفته از مذاکره", value: formatRate(kpi?.funnel?.lostFromNegotiation) },
                { label: "هنوز باز از مذاکره", value: formatRate(kpi?.funnel?.openFromNegotiation) },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <span className="font-medium text-foreground">{item.label}</span>
                  <span className="font-semibold tabular-nums">{item.value}</span>
                </div>
              ))}
            </div>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="border-border/60 bg-muted/40 hover:bg-transparent">
                    <TableHead className="h-11 font-semibold">شاخص</TableHead>
                    <TableHead className="h-11 text-left font-semibold">مقدار</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {DROP_OFF_ROWS.map((row) => {
                    const rate = kpi?.funnel?.dropOff?.[row.key];
                    return (
                      <TableRow key={row.key} className="border-border/50">
                        <TableCell className="py-3 font-medium">{row.label}</TableCell>
                        <TableCell className="py-3 text-left font-semibold tabular-nums">
                          {rate == null ? "—" : formatRate(rate)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  <TableRow className="border-border/50">
                    <TableCell className="py-3 font-medium">بسته از کوهورت</TableCell>
                    <TableCell className="py-3 text-left font-semibold tabular-nums">
                      {formatRate(kpi?.funnel?.closedFromCohort)}
                    </TableCell>
                  </TableRow>
                  <TableRow className="border-border/50">
                    <TableCell className="py-3 font-medium">از دست‌رفته از کوهورت</TableCell>
                    <TableCell className="py-3 text-left font-semibold tabular-nums">
                      {formatRate(kpi?.funnel?.lostFromCohort)}
                    </TableCell>
                  </TableRow>
                  <TableRow className="border-border/50">
                    <TableCell className="py-3 font-medium">بسته از مذاکره</TableCell>
                    <TableCell className="py-3 text-left font-semibold tabular-nums">
                      {formatRate(kpi?.funnel?.closedFromNegotiation)}
                    </TableCell>
                  </TableRow>
                  <TableRow className="border-border/50">
                    <TableCell className="py-3 font-medium">از دست‌رفته از مذاکره</TableCell>
                    <TableCell className="py-3 text-left font-semibold tabular-nums">
                      {formatRate(kpi?.funnel?.lostFromNegotiation)}
                    </TableCell>
                  </TableRow>
                  <TableRow className="border-border/50">
                    <TableCell className="py-3 font-medium">هنوز باز از مذاکره</TableCell>
                    <TableCell className="py-3 text-left font-semibold tabular-nums">
                      {formatRate(kpi?.funnel?.openFromNegotiation)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      </AnalyticsSection>

      <AnalyticsSection
        title="طول چرخه"
        description="میانهٔ روز تقویمی تهران — لید و معاملهٔ باز در نمونه نیستند"
      >
        {kpi?.cycle?.estimated ? (
          <div className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-2 text-xs text-amber-800 dark:text-amber-200">
            بخشی از نمونهٔ چرخه از فیلدهای بک‌فیل‌شدهٔ لید است.
          </div>
        ) : null}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <>
              <MetricCardSkeleton />
              <MetricCardSkeleton />
              <MetricCardSkeleton />
            </>
          ) : (
            <>
              <MetricCard
                title="چرخه لید"
                value={formatCalendarDays(kpi?.cycle?.leadDaysMedian)}
                icon={TimerIcon}
                color="violet"
                comparison={`${formatNumber(kpi?.cycle?.leadSample ?? 0)} معاملهٔ بسته‌شده`}
              />
              <MetricCard
                title="تأخیر بازدید"
                value={formatCalendarDays(kpi?.cycle?.visitLagDaysMedian)}
                icon={HourglassIcon}
                color="amber"
                comparison={`${formatNumber(kpi?.cycle?.visitSample ?? 0)} لید با بازدید`}
              />
              <MetricCard
                title="چرخه معامله"
                value={formatCalendarDays(kpi?.cycle?.dealDaysMedian)}
                icon={FilterIcon}
                color="emerald"
                comparison={`${formatNumber(kpi?.cycle?.dealSample ?? 0)} معامله در بازه`}
              />
              <MetricCard
                title="تأخیر توافق"
                value={formatCalendarDays(kpi?.cycle?.agreeLagDaysMedian)}
                icon={ClockIcon}
                color="cyan"
                comparison="از ایجاد تا توافق"
              />
              <MetricCard
                title="بستن پس از توافق"
                value={formatCalendarDays(kpi?.cycle?.closeAfterAgreeDaysMedian)}
                icon={CalendarCheckIcon}
                color="blue"
                comparison="از توافق تا بستن"
              />
            </>
          )}
        </div>
      </AnalyticsSection>

      <AnalyticsSection
        title="پیگیری به‌موقع"
        description="فعالیت‌های تکمیل‌شدهٔ تماس، جلسه، بازدید و یادآور — زمان تکمیل در بازه و نه دیرتر از زمان برنامه‌ریزی"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {loading ? (
            <>
              <MetricCardSkeleton emphasis="primary" />
              <MetricCardSkeleton />
            </>
          ) : (
            <>
              <MetricCard
                title="سهم پیگیری به‌موقع"
                value={formatRate(kpi?.followUpOnTime?.onTimeRate)}
                icon={CalendarCheckIcon}
                color="emerald"
                comparison={`${formatNumber(kpi?.followUpOnTime?.sampleSize ?? 0)} فعالیت در نمونه`}
                emphasis="primary"
              />
              <MetricCard
                title="خارج‌شده بدون تکمیل"
                value={formatNumber(kpi?.followUpOnTime?.excludedIncomplete ?? 0)}
                icon={ClockIcon}
                color="rose"
                comparison="تکمیل‌شده بدون ثبت زمان تکمیل"
              />
            </>
          )}
        </div>
      </AnalyticsSection>

      {showOrg ? (
        <AnalyticsSection
          title="تفکیک سازمانی"
          description="فقط برای مدیر و سوپرادمین — انتساب معامله فقط مسئول اصلی"
        >
          <div className="grid grid-cols-1 gap-4">
            <BarChart
              title="عملکرد کارشناسان"
              subtitle="معاملات بسته‌شده (بدون مشارکت) و فعالیت‌های تکمیل‌شده"
              data={
                consultantChartData.length > 0
                  ? consultantChartData
                  : [{ name: "بدون داده", deals: 0, activities: 0 }]
              }
              index="name"
              series={[
                { key: "deals", label: "معاملات", color: "emerald" },
                { key: "activities", label: "فعالیت‌ها", color: "blue" },
              ]}
              yAxisLabel="تعداد"
              height="h-[340px]"
            />
          </div>
        </AnalyticsSection>
      ) : null}

      <AnalyticsSection
        title="جدول خلاصه گزارش"
        description="شاخص‌های نسخه ۱ و ۲ به‌صورت جدولی"
        actions={
          <Button variant="outline" size="sm" onClick={() => handleExport("print")}>
            <TableIcon className="size-4" /> چاپ جدول
          </Button>
        }
      >
        <Card className="overflow-hidden rounded-2xl border-border/60 p-0">
          <div className="divide-y divide-border/50 md:hidden">
            {reportRows.map((row) => (
              <div
                key={row.metric}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <span className="font-medium text-foreground">{row.metric}</span>
                <span className="text-left font-semibold tabular-nums">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-border/60 bg-muted/40 hover:bg-transparent">
                  <TableHead className="h-11 font-semibold">شاخص</TableHead>
                  <TableHead className="h-11 text-left font-semibold">مقدار</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reportRows.map((row) => (
                  <TableRow key={row.metric} className="border-border/50">
                    <TableCell className="py-3 font-medium">{row.metric}</TableCell>
                    <TableCell className="py-3 text-left font-semibold tabular-nums">
                      {row.value}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </AnalyticsSection>

      <div className="flex items-center gap-2 rounded-xl border border-border/50 bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
        <WalletIcon className="size-3.5 shrink-0" />
        حجم مالی (تومان): فروش/پیش‌فروش = مبلغ توافق؛ اجاره = رهن + (اجاره × مدت). مشارکت جداست.
        {activityTotal > 0 ? (
          <span className="inline-flex items-center gap-1">
            <PhoneIcon className="size-3" />
            تماس مؤثر فقط «برقرار شد» یا «علاقه نشان داد» است.
          </span>
        ) : null}
      </div>
    </div>
  );
}
