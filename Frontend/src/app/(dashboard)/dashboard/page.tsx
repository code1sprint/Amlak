"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircleIcon, InfoIcon, LayoutDashboardIcon } from "lucide-react";

import { PageHeader } from "@/components/shared";
import { SelectField } from "@/components/ui/select-field";
import { REPORT_DATE_RANGES, reportRangeLabel } from "@/modules/reports/report-range";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import { DashboardMetrics } from "@/modules/dashboard/dashboard-metrics";
import { RecentActivity } from "@/modules/dashboard/recent-activity";
import { RecentCustomers } from "@/modules/dashboard/recent-customers";
import { RecentProperties } from "@/modules/dashboard/recent-properties";
import { ConsultantLeaderboard } from "@/modules/dashboard/consultant-leaderboard";
import { FollowUpTeamPulse } from "@/modules/dashboard/follow-up-team-pulse";
import { FollowUpCueBanner } from "@/modules/followups/follow-up-cue-banner";
import { canViewOrgReports } from "@/lib/crm-access";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import { BarChart, DonutChart, Heatmap, MetricCardSkeleton } from "@/components/analytics";
import type { ChartColor } from "@/components/analytics/types/analytics";
import { ACTIVITY_TYPE_LABELS, DEAL_TYPE_LABELS } from "@/constants";
import {
  ActivityType,
  DealType,
  PermissionAction,
  PermissionModule,
} from "@/types";

const PALETTE: ChartColor[] = ["blue", "violet", "emerald", "amber", "rose", "cyan"];

const DEAL_TYPES = [
  DealType.SALE,
  DealType.PRE_SALE,
  DealType.RENT,
  DealType.PARTICIPATION,
] as const;

function activityLabel(type: string): string {
  return ACTIVITY_TYPE_LABELS[type as ActivityType] ?? type;
}

function dealLabel(type: string): string {
  return DEAL_TYPE_LABELS[type as DealType] ?? type;
}

export default function DashboardPage() {
  const [dateRange, setDateRange] = React.useState<string>("month");
  const {
    kpiLoading,
    listsLoading,
    error,
    kpi,
    heatmap,
    leaderboard,
    recentActivities,
    recentCustomers,
    recentProperties,
    customerNameById,
    activities,
    users,
  } = useDashboardData(dateRange);
  const currentUser = useUserStore((s) => s.currentUser);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canViewOrg = canViewOrgReports(
    currentUser?.role,
    hasPermission(PermissionModule.REPORTS, PermissionAction.VIEW_ORG),
  );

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

  const isCurrentMonthEmpty =
    dateRange === "month" &&
    !kpiLoading &&
    (kpi?.activitiesByType?.length ?? 0) === 0 &&
    (kpi?.propertiesRegistered?.count ?? 0) === 0 &&
    (kpi?.closedDeals?.byType?.SALE?.count ?? 0) === 0 &&
    (kpi?.closedDeals?.byType?.RENT?.count ?? 0) === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="داشبورد"
        description={`شاخص‌های عملکرد ${reportRangeLabel(dateRange)}، به‌همراه خلاصهٔ عملیاتی تیم.`}
        breadcrumbs={[{ label: "خانه", href: "/dashboard" }, { label: "داشبورد" }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SelectField
              value={dateRange}
              onValueChange={setDateRange}
              triggerClassName="h-8 w-[150px] text-xs bg-background"
              options={REPORT_DATE_RANGES.map((r) => ({ value: r.value, label: r.label }))}
            />
            <Link
              href="/reports"
              className="inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <LayoutDashboardIcon className="size-3.5" />
              گزارش کامل
            </Link>
          </div>
        }
      />

      {isCurrentMonthEmpty ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs text-foreground/90">
          <div className="flex items-center gap-2">
            <InfoIcon className="size-4 shrink-0 text-primary" />
            <span>ماه جدید جلالی به‌تازگی آغاز شده و هنوز رکوردی در ماه جاری ثبت نشده است.</span>
          </div>
          <div className="flex items-center gap-2 font-medium">
            <button
              type="button"
              onClick={() => setDateRange("prev_month")}
              className="text-primary hover:underline"
            >
              مشاهده ماه گذشته
            </button>
            <span className="text-muted-foreground">•</span>
            <button
              type="button"
              onClick={() => setDateRange("30")}
              className="text-primary hover:underline"
            >
              ۳۰ روز اخیر
            </button>
            <span className="text-muted-foreground">•</span>
            <button
              type="button"
              onClick={() => setDateRange("all")}
              className="text-primary hover:underline"
            >
              کل سوابق
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="flex items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircleIcon className="size-4 shrink-0" />
          {error}
        </div>
      ) : null}

      {kpi?.estimated ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
          بخشی از اعداد این بازه تخمینی است (بک‌فیل تاریخی فیلدهای لید).
        </div>
      ) : null}

      <FollowUpCueBanner activities={activities} />

      {kpiLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <MetricCardSkeleton key={`v1-${i}`} emphasis={i === 0 ? "primary" : "default"} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <MetricCardSkeleton key={`v2-${i}`} emphasis="compact" />
            ))}
          </div>
        </div>
      ) : (
        <DashboardMetrics kpi={kpi} />
      )}

      {canViewOrg ? (
        <FollowUpTeamPulse
          activities={activities}
          users={users}
          loading={listsLoading}
        />
      ) : null}

      <div className={canViewOrg ? "grid grid-cols-1 gap-4 lg:grid-cols-3" : "space-y-4"}>
        <div className={canViewOrg ? "lg:col-span-2" : undefined}>
          <BarChart
            title="فعالیت‌های تکمیل‌شده"
            subtitle={`بر اساس نوع فعالیت در ${reportRangeLabel(dateRange)}`}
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
            status={kpiLoading ? "loading" : "success"}
          />
        </div>
        {canViewOrg ? (
          <DonutChart
            title="معاملات بر اساس نوع"
            subtitle={`تعداد بسته‌شده در ${reportRangeLabel(dateRange)} — مشارکت جدا نمایش داده می‌شود`}
            data={dealTypeData}
            colors={dealTypeColors}
            centerLabel="معاملات"
            height="h-[320px]"
            status={kpiLoading ? "loading" : "success"}
          />
        ) : null}
        <div className={canViewOrg ? "lg:col-span-2" : undefined}>
          <Heatmap
            title="نقشه حرارتی فعالیت‌ها"
            subtitle="حداکثر ۱۰۰۰ فعالیت اخیر، پنجرهٔ ۶۰ روز بر اساس زمان برنامه‌ریزی — روزهای قدیمی‌تر در حجم بالا ناقص‌اند. شاخص کلیدی نیست."
            data={heatmap}
          />
        </div>
        {canViewOrg ? (
          <ConsultantLeaderboard
            ranking={leaderboard}
            loading={kpiLoading || listsLoading}
            rangeLabel={reportRangeLabel(dateRange)}
          />
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <RecentActivity
          activities={recentActivities}
          loading={listsLoading}
          customerNameById={customerNameById}
        />
        <RecentCustomers customers={recentCustomers} loading={listsLoading} />
        <RecentProperties properties={recentProperties} loading={listsLoading} />
      </div>
    </div>
  );
}
