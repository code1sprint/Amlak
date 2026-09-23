"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { AlertCircleIcon, LayoutDashboardIcon } from "lucide-react";

import { PageHeader, CardSkeleton } from "@/components/shared";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import { DashboardMetrics } from "@/modules/dashboard/dashboard-metrics";
import { RecentActivity } from "@/modules/dashboard/recent-activity";
import { RecentCustomers } from "@/modules/dashboard/recent-customers";
import { RecentProperties } from "@/modules/dashboard/recent-properties";
import { ConsultantLeaderboard } from "@/modules/dashboard/consultant-leaderboard";
import { FollowUpTeamPulse } from "@/modules/dashboard/follow-up-team-pulse";
import { FollowUpCueBanner } from "@/modules/followups/follow-up-cue-banner";
import { isCrmManagerRole } from "@/lib/crm-access";
import { useUserStore } from "@/store/user-store";
import {
  AreaChart,
  LineChart,
  BarChart,
  DonutChart,
  Heatmap,
} from "@/components/analytics";
import type { ChartColor } from "@/components/analytics/types/analytics";
import { CUSTOMER_ROLE_LABELS, PROPERTY_STATUS_LABELS } from "@/constants";
import { PropertyStatus } from "@/types";

const STATUS_COLORS: Record<string, ChartColor> = {
  [PropertyStatus.AVAILABLE]: "emerald",
  [PropertyStatus.RESERVED]: "amber",
  [PropertyStatus.SOLD]: "rose",
  [PropertyStatus.RENTED]: "blue",
};

export default function DashboardPage() {
  const {
    loading,
    error,
    kpis,
    salesTrend,
    customerTypeDistribution,
    propertyStatusDistribution,
    monthlyActivity,
    heatmap,
    leaderboard,
    recentActivities,
    recentCustomers,
    recentProperties,
    customerNameById,
    activities,
    users,
  } = useDashboardData();
  const currentUser = useUserStore((s) => s.currentUser);
  const isManager = isCrmManagerRole(currentUser?.role);

  // Transform customer type data for DonutChart
  const customerTypeData = customerTypeDistribution.map((d) => ({
    name: CUSTOMER_ROLE_LABELS[d.name as keyof typeof CUSTOMER_ROLE_LABELS] ?? d.name,
    value: d.value,
  }));
  const customerTypeColors = customerTypeDistribution.map((_, i) => {
    const palette: ChartColor[] = ["blue", "violet", "emerald", "amber", "rose", "cyan"];
    return palette[i % palette.length];
  });

  // Property status data — flat single-series shape; each bar is colored
  // individually via the `colors` prop (proper Recharts `<Cell>` approach).
  const propertyStatusData = propertyStatusDistribution.map((d) => ({
    label: PROPERTY_STATUS_LABELS[d.name as PropertyStatus] ?? d.name,
    value: d.value,
  }));
  const propertyStatusColors = propertyStatusDistribution.map(
    (d) => STATUS_COLORS[d.name] ?? "slate",
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="داشبورد"
        description="خلاصه‌ای از وضعیت مشتریان، املاک و فعالیت‌های اخیر."
        breadcrumbs={[{ label: "خانه", href: "/dashboard" }, { label: "داشبورد" }]}
        actions={
          <span className="inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-xs text-muted-foreground">
            <LayoutDashboardIcon className="size-3.5" />
            نمای کلی
          </span>
        }
      />

      {error ? (
        <div className="flex items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircleIcon className="size-4 shrink-0" />
          {error}
        </div>
      ) : null}

      <FollowUpCueBanner activities={activities} />

      {/* Row 1 — Metric cards */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <DashboardMetrics kpis={kpis} />
      )}

      {isManager ? (
        <FollowUpTeamPulse
          activities={activities}
          users={users}
          loading={loading}
        />
      ) : null}

      {/* Row 2 — Sales trend (2/3) + Customer type donut (1/3) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="grid grid-cols-1 gap-4 lg:grid-cols-3"
      >
        <div className="lg:col-span-2">
          <AreaChart
            title="روند فروش و سرنخ‌ها"
            subtitle="مقایسه سرنخ‌های جدید و معاملات بسته‌شده (۶ ماه اخیر)"
            data={salesTrend as unknown as Record<string, unknown>[]}
            index="month"
            series={[
              { key: "leads", label: "سرنخ‌ها", color: "blue" },
              { key: "sales", label: "فروش", color: "emerald" },
            ]}
          />
        </div>
        <DonutChart
          title="مشتریان بر اساس نوع"
          subtitle="بخش‌بندی سرنخ‌ها"
          data={customerTypeData}
          colors={customerTypeColors}
        />
      </motion.div>

      {/* Row 3 — Property status bar + Monthly activity line */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BarChart
          title="املاک بر اساس وضعیت"
          subtitle="تفکیک موجودی"
          data={propertyStatusData}
          index="label"
          series={[{ key: "value", label: "تعداد", color: "blue" }]}
          colors={propertyStatusColors}
        />
        <LineChart
          title="تفکیک فعالیت‌ها"
          subtitle="تماس‌ها، جلسات و بازدیدها در هر ماه"
          data={monthlyActivity as unknown as Record<string, unknown>[]}
          index="month"
          series={[
            { key: "call", label: "تماس", color: "blue" },
            { key: "meeting", label: "جلسه", color: "violet" },
            { key: "visit", label: "بازدید", color: "emerald" },
            { key: "other", label: "سایر", color: "slate" },
          ]}
        />
      </div>

      {/* Row 4 — Heatmap (2/3) + Leaderboard (1/3) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Heatmap
            title="نقشه حرارتی فعالیت‌ها"
            subtitle="شدت تعامل بر اساس روز و ساعت (۶۰ روز اخیر)"
            data={heatmap}
          />
        </div>
        <ConsultantLeaderboard ranking={leaderboard} loading={loading} />
      </div>

      {/* Row 5 — Recent activity + Recent customers + Recent properties */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <RecentActivity
          activities={recentActivities}
          loading={loading}
          customerNameById={customerNameById}
        />
        <RecentCustomers customers={recentCustomers} loading={loading} />
        <RecentProperties properties={recentProperties} loading={loading} />
      </div>
    </div>
  );
}
