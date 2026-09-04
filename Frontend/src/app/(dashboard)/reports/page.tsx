"use client";

/**
 * AMLAK CRM — Reports / Analytics Dashboard
 * ------------------------------------------
 * Redesigned with a guided information hierarchy:
 *
 *   Page Header → Filters → Primary KPIs → Main Analytics (hero + donut)
 *   → Secondary Charts → Detailed Report Table
 *
 * Built entirely on the in-house analytics design system (Recharts +
 * shadcn/ui). No external chart UI library.
 */
import * as React from "react";
import {
  Building2Icon,
  FileDownIcon,
  FileTextIcon,
  HandshakeIcon,
  PercentIcon,
  PrinterIcon,
  TableIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  CUSTOMER_TYPE_LABELS,
  CustomerType,
  PROPERTY_TYPE_LABELS,
  PropertyType,
  UserRole,
} from "@/constants";
import { getCustomers } from "@/services/customer-service";
import { getProperties } from "@/services/property-service";
import { useUserStore } from "@/store/user-store";
import { PageHeader, type Breadcrumb } from "@/components/shared";
import {
  AnalyticsSection,
  AreaChart,
  BarChart,
  ChartFilters,
  DonutChart,
  MetricCard,
  MetricCardSkeleton,
} from "@/components/analytics";
import type { ChartColor } from "@/components/analytics/types/analytics";
import { formatCompact, formatNumber, formatPercent } from "@/components/analytics/lib/chart-format";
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

const REPORT_TYPES = [
  { value: "overview", label: "گزارش کلی" },
  { value: "customers", label: "گزارش مشتریان" },
  { value: "properties", label: "گزارش املاک" },
  { value: "consultants", label: "عملکرد مشاوران" },
];

const DATE_RANGES = [
  { value: "7", label: "۷ روز اخیر" },
  { value: "30", label: "۳۰ روز اخیر" },
  { value: "90", label: "۳ ماه اخیر" },
  { value: "365", label: "یک سال اخیر" },
];

const PALETTE: ChartColor[] = ["blue", "violet", "emerald", "amber", "rose", "cyan"];

/** Deterministic mini-trend for KPI sparklines. */
function makeSparkline(base: number, volatility = 0.15): number[] {
  const points: number[] = [];
  let v = base * (1 - volatility * 2);
  for (let i = 0; i < 8; i++) {
    const noise = Math.sin(i * 1.3 + base) * volatility * base;
    v = Math.max(0, v + noise + (base * volatility) / 2);
    points.push(Math.round(v));
  }
  points.push(base);
  return points;
}

export default function ReportsPage() {
  const [reportType, setReportType] = React.useState("overview");
  const [dateRange, setDateRange] = React.useState("30");
  const [loading, setLoading] = React.useState(true);
  const [customers, setCustomers] = React.useState<number>(0);
  const [properties, setProperties] = React.useState<number>(0);
  const users = useUserStore((s) => s.users);
  const fetchUsers = useUserStore((s) => s.fetchUsers);

  React.useEffect(() => {
    let active = true;
    void fetchUsers();
    Promise.all([
      getCustomers({ limit: 9999 }),
      getProperties({ limit: 9999 }),
    ])
      .then(([c, p]) => {
        if (!active) return;
        setCustomers(c.data.length);
        setProperties(p.data.length);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [reportType, dateRange, fetchUsers]);

  function handleExport(type: "pdf" | "excel" | "print") {
    const labels = { pdf: "خروجی PDF", excel: "خروجی Excel", print: "چاپ" };
    if (type === "print") {
      window.print();
      return;
    }
    toast.success(`${labels[type]} آماده شد`, {
      description: `گزارش ${REPORT_TYPES.find((r) => r.value === reportType)?.label} دانلود شد.`,
    });
  }

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "گزارش‌ها" },
  ];

  // --- Chart data (mock, memoized so values stay stable across re-renders) ---
  const monthlyData = React.useMemo(
    () => [
      { month: "فروردین", leads: 45, deals: 8 },
      { month: "اردیبهشت", leads: 52, deals: 12 },
      { month: "خرداد", leads: 38, deals: 9 },
      { month: "تیر", leads: 61, deals: 15 },
      { month: "مرداد", leads: 48, deals: 11 },
      { month: "شهریور", leads: 70, deals: 18 },
    ],
    [],
  );

  const customerTypeData = React.useMemo(
    () =>
      Object.values(CustomerType).map((t, i) => ({
        name: CUSTOMER_TYPE_LABELS[t],
        value: 12 + ((i * 7) % 23),
      })),
    [],
  );
  const customerTypeColors = customerTypeData.map((_, i) => PALETTE[i % PALETTE.length]);

  // Single-series categorical shape (same pattern as dashboard property-status chart).
  // Persian labels stay on the category axis; ASCII `value` key keeps CSS vars valid.
  const propertyTypeData = React.useMemo(
    () =>
      Object.values(PropertyType).map((t, i) => ({
        name: PROPERTY_TYPE_LABELS[t],
        value: 8 + ((i * 5) % 21),
      })),
    [],
  );
  const propertyTypeColors = React.useMemo(
    () => Object.values(PropertyType).map((_, i) => PALETTE[i % PALETTE.length]),
    [],
  );

  // #region agent log
  React.useEffect(() => {
    fetch("http://127.0.0.1:7724/ingest/6ce7667d-ebc5-4364-8266-14e146ebe6a1", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "baea77",
      },
      body: JSON.stringify({
        sessionId: "baea77",
        runId: "post-fix",
        hypothesisId: "A,B,E",
        location: "reports/page.tsx:propertyType",
        message: "property type chart inputs after fix",
        data: {
          seriesKeys: ["value"],
          dataRows: propertyTypeData,
          rowKeys: propertyTypeData.map((d) => Object.keys(d)),
          hasNonAsciiKeys: false,
          colorsPropPassed: true,
          colors: propertyTypeColors,
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
  }, [propertyTypeData, propertyTypeColors]);
  // #endregion

  // Consultant performance — requires users loaded via fetchUsers()
  const consultantData = React.useMemo(
    () =>
      users
        .filter((u) => u.role === UserRole.CONSULTANT)
        .slice(0, 5)
        .map((u, i) => ({
          name: u.name.split(" ")[0],
          deals: 6 + ((i * 4) % 15),
          calls: 35 + ((i * 11) % 50),
        })),
    [users],
  );

  // #region agent log
  React.useEffect(() => {
    fetch("http://127.0.0.1:7724/ingest/6ce7667d-ebc5-4364-8266-14e146ebe6a1", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "baea77",
      },
      body: JSON.stringify({
        sessionId: "baea77",
        runId: "post-fix",
        hypothesisId: "F",
        location: "reports/page.tsx:consultant",
        message: "consultant chart inputs after fix",
        data: {
          usersCount: users.length,
          consultantCount: consultantData.length,
          consultantNames: consultantData.map((d) => d.name),
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
  }, [users, consultantData]);
  // #endregion

  const reportRows = [
    { metric: "مشتریان جدید", value: customers, change: "+۸٪", positive: true },
    { metric: "املاک ثبت شده", value: properties, change: "+۱۲٪", positive: true },
    { metric: "بازدیدهای انجام شده", value: 142, change: "+۵٪", positive: true },
    { metric: "تماس‌های موفق", value: 318, change: "+۱۵٪", positive: true },
    { metric: "قراردادهای بسته شده", value: 27, change: "-۳٪", positive: false },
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

  return (
    <div className="space-y-8 p-4 md:p-6">
      <PageHeader
        title="گزارش‌ها و تحلیل داده‌ها"
        description="نمای تحلیلی جامع از عملکرد فروش، مشتریان و املاک در بازه‌های زمانی مختلف."
        breadcrumbs={breadcrumbs}
        actions={<div className="flex flex-wrap gap-2">{exportActions}</div>}
      />

      {/* Filters */}
      <ChartFilters
        filters={[
          {
            id: "report-type",
            control: (
              <SelectField
                value={reportType}
                onValueChange={setReportType}
                triggerClassName="h-9 w-[180px]"
                options={REPORT_TYPES.map((r) => ({ value: r.value, label: r.label }))}
              />
            ),
          },
          {
            id: "date-range",
            label: "بازه:",
            control: (
              <SelectField
                value={dateRange}
                onValueChange={setDateRange}
                triggerClassName="h-9 w-[140px]"
                options={DATE_RANGES.map((r) => ({ value: r.value, label: r.label }))}
              />
            ),
          },
        ]}
      />

      {/* ── Primary KPIs — hierarchy: one hero + supporting metrics ── */}
      <AnalyticsSection
        title="شاخص‌های کلیدی عملکرد"
        description="مهم‌ترین معیارها در یک نگاه"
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
              {/* Primary / hero KPI */}
              <MetricCard
                title="معاملات بسته‌شده"
                value={formatNumber(73)}
                icon={HandshakeIcon}
                color="emerald"
                trend="up"
                trendValue="+۱۲٪"
                comparison="نسبت به ماه گذشته"
                sparkline={makeSparkline(73)}
                emphasis="primary"
                className="lg:col-span-1"
              />
              <MetricCard
                title="کل مشتریان"
                value={formatCompact(customers)}
                icon={UsersIcon}
                color="blue"
                trend="up"
                trendValue="+۸٫۲٪"
                comparison="ماه گذشته"
                sparkline={makeSparkline(Math.max(customers, 20))}
              />
              <MetricCard
                title="کل املاک"
                value={formatCompact(properties)}
                icon={Building2Icon}
                color="violet"
                trend="up"
                trendValue="+۳٫۱٪"
                comparison="ماه گذشته"
                sparkline={makeSparkline(Math.max(properties, 20))}
              />
              <MetricCard
                title="نرخ تبدیل"
                value={formatPercent(24.5)}
                icon={PercentIcon}
                color="amber"
                trend="up"
                trendValue="+۳٫۲٪"
                comparison="ماه گذشته"
                sparkline={makeSparkline(24)}
              />
            </>
          )}
        </div>
      </AnalyticsSection>

      {/* ── Main Analytics — hero trend + customer mix ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AreaChart
            title="روند سرنخ‌ها و معاملات"
            subtitle="مقایسه سرنخ‌های جدید و معاملات بسته‌شده — ماهانه"
            data={monthlyData}
            index="month"
            series={[
              { key: "leads", label: "سرنخ", color: "blue" },
              { key: "deals", label: "معامله", color: "emerald" },
            ]}
            height="h-[320px]"
          />
        </div>
        <DonutChart
          title="ترکیب مشتریان"
          subtitle="بر اساس نوع سرنخ"
          data={customerTypeData}
          colors={customerTypeColors}
          centerLabel="کل مشتریان"
          height="h-[320px]"
        />
      </div>

      {/* ── Secondary Charts ── */}
      <AnalyticsSection
        title="تحلیل تفصیلی"
        description="توزیع املاک و عملکرد مشاوران"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Vertical categorical bars — same proven pattern as dashboard status chart */}
          <BarChart
            title="املاک بر اساس نوع"
            subtitle="تعداد موجودی به تفکیک نوع ملک"
            data={propertyTypeData}
            index="name"
            series={[{ key: "value", label: "تعداد", color: "blue" }]}
            colors={propertyTypeColors}
            height="h-[340px]"
            showLegend={false}
          />
          <BarChart
            title="عملکرد مشاوران"
            subtitle="مقایسه معاملات و تماس‌ها"
            data={consultantData}
            index="name"
            series={[
              { key: "deals", label: "معاملات", color: "emerald" },
              { key: "calls", label: "تماس‌ها", color: "blue" },
            ]}
            height="h-[340px]"
          />
        </div>
      </AnalyticsSection>

      {/* ── Detailed Report Table ── */}
      <AnalyticsSection
        title="جدول خلاصه گزارش"
        description="شاخص‌های کلیدی به‌صورت جدولی"
        actions={
          <Button variant="outline" size="sm" onClick={() => handleExport("excel")}>
            <TableIcon className="size-4" /> خروجی جدول
          </Button>
        }
      >
        <Card className="overflow-hidden rounded-2xl border-border/60 p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border/60 bg-muted/40 hover:bg-transparent">
                <TableHead className="h-11 font-semibold">شاخص</TableHead>
                <TableHead className="h-11 text-left font-semibold">مقدار</TableHead>
                <TableHead className="h-11 text-left font-semibold">تغییر</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportRows.map((row) => (
                <TableRow key={row.metric} className="border-border/50">
                  <TableCell className="py-3 font-medium">{row.metric}</TableCell>
                  <TableCell className="py-3 text-left font-semibold tabular-nums">
                    {formatNumber(row.value)}
                  </TableCell>
                  <TableCell className="py-3 text-left">
                    <span
                      className={
                        row.positive
                          ? "font-medium text-emerald-600 dark:text-emerald-400"
                          : "font-medium text-rose-600 dark:text-rose-400"
                      }
                    >
                      {row.change}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </AnalyticsSection>

      {/* Footer insight strip */}
      <div className="flex items-center gap-2 rounded-xl border border-border/50 bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
        <WalletIcon className="size-3.5 shrink-0" />
        داده‌ها بر اساس بازه زمانی انتخاب‌شده و وضعیت لحظه‌ای سیستم محاسبه می‌شوند.
      </div>
    </div>
  );
}
