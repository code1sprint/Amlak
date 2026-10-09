"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Building2Icon,
  CalendarCheckIcon,
  ClockIcon,
  FilterIcon,
  HandshakeIcon,
  PercentIcon,
  TimerIcon,
} from "lucide-react";

import { MetricCard, type MetricColor } from "@/components/analytics";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
} from "@/components/analytics/lib/chart-format";
import { closedDealTotals } from "@/hooks/use-dashboard-data";
import type { KpiResponse } from "@/types";

export interface DashboardMetricsProps {
  kpi: KpiResponse | null;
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

function formatCalendarDays(value?: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} روز`;
}

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" as const } },
};

export function DashboardMetrics({ kpi }: DashboardMetricsProps) {
  const totals = closedDealTotals(kpi);
  const participationNote =
    totals.participationCount > 0
      ? ` · مشارکت ${formatNumber(totals.participationCount)} / ${formatCurrency(totals.participationVolume)}`
      : "";

  const v1 = [
    {
      title: "معاملات بسته‌شده",
      value: formatNumber(totals.count),
      icon: HandshakeIcon,
      color: "emerald" as MetricColor,
      comparison: `${formatCurrency(totals.volume)}${participationNote}`,
      emphasis: "primary" as const,
    },
    {
      title: "فایل ثبت‌شده",
      value: formatNumber(kpi?.propertiesRegistered.count ?? 0),
      icon: Building2Icon,
      color: "violet" as MetricColor,
      comparison: "بدون پیش‌نویس",
    },
    {
      title: "نرخ معامله",
      value: formatRate(kpi?.conversion.dealRate),
      icon: PercentIcon,
      color: "amber" as MetricColor,
      comparison: `${formatNumber(kpi?.conversion.cohortSize ?? 0)} لید در کوهورت · بازدید ${formatRate(kpi?.conversion.visitRate)} · بازدید←معامله ${formatRate(kpi?.conversion.visitToDealRate)}`,
    },
    {
      title: "پاسخ به‌موقع",
      value: formatRate(kpi?.responseTime.onTimeRate),
      icon: ClockIcon,
      color: "blue" as MetricColor,
      comparison: `میانه ${formatMinutes(kpi?.responseTime.medianMinutes ?? 0)}`,
    },
  ];

  const v2 = [
    {
      title: "پیگیری به‌موقع",
      value: formatRate(kpi?.followUpOnTime?.onTimeRate),
      icon: CalendarCheckIcon,
      color: "emerald" as MetricColor,
      comparison: `${formatNumber(kpi?.followUpOnTime?.sampleSize ?? 0)} فعالیت در نمونه`,
    },
    {
      title: "چرخهٔ لید",
      value: formatCalendarDays(kpi?.cycle?.leadDaysMedian),
      icon: TimerIcon,
      color: "violet" as MetricColor,
      comparison: `${formatNumber(kpi?.cycle?.leadSample ?? 0)} معاملهٔ بسته‌شده`,
    },
    {
      title: "چرخهٔ معامله",
      value: formatCalendarDays(kpi?.cycle?.dealDaysMedian),
      icon: FilterIcon,
      color: "cyan" as MetricColor,
      comparison: `${formatNumber(kpi?.cycle?.dealSample ?? 0)} معامله در بازه`,
    },
    {
      title: "بسته از کوهورت",
      value: formatRate(kpi?.funnel?.closedFromCohort),
      icon: HandshakeIcon,
      color: "rose" as MetricColor,
      comparison: `${formatNumber(kpi?.funnel?.cohortSize ?? 0)} لید در کوهورت`,
    },
  ];

  return (
    <div className="space-y-4">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        {v1.map((m) => (
          <motion.div key={m.title} variants={item}>
            <MetricCard
              title={m.title}
              value={m.value}
              icon={m.icon}
              color={m.color}
              comparison={m.comparison}
              emphasis={m.emphasis}
              className="h-full"
            />
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        {v2.map((m) => (
          <motion.div key={m.title} variants={item}>
            <MetricCard
              title={m.title}
              value={m.value}
              icon={m.icon}
              color={m.color}
              comparison={m.comparison}
              emphasis="compact"
              className="h-full"
            />
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
