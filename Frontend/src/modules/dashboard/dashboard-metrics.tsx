"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Building2Icon,
  CalendarCheckIcon,
  PhoneIcon,
  TrendingUpIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react";

import { MetricCard, type MetricColor } from "@/components/analytics";
import { formatNumber, formatPercent } from "@/components/analytics/lib/chart-format";
import type { DashboardKpis } from "@/hooks/use-dashboard-data";

export interface DashboardMetricsProps {
  kpis: DashboardKpis;
}

/** Generate a deterministic mini-trend for the sparkline. */
function makeSparkline(base: number, volatility: number = 0.15): number[] {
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

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" as const } },
};

export function DashboardMetrics({ kpis }: DashboardMetricsProps) {
  const metrics = [
    {
      title: "کل مشتریان",
      value: formatNumber(kpis.totalCustomers),
      icon: UsersIcon,
      color: "blue" as MetricColor,
      trend: "up" as const,
      trendValue: "+۸٫۲٪",
      comparison: "ماه گذشته",
      sparkline: makeSparkline(kpis.totalCustomers),
    },
    {
      title: "کل املاک",
      value: formatNumber(kpis.totalProperties),
      icon: Building2Icon,
      color: "emerald" as MetricColor,
      trend: "up" as const,
      trendValue: "+۳٫۱٪",
      comparison: "ماه گذشته",
      sparkline: makeSparkline(kpis.totalProperties),
    },
    {
      title: "بازدیدهای امروز",
      value: formatNumber(kpis.todaysVisits),
      icon: CalendarCheckIcon,
      color: "amber" as MetricColor,
      trend: kpis.todaysVisits > 0 ? ("up" as const) : ("flat" as const),
      trendValue: kpis.todaysVisits > 0 ? "+۱۲٪" : "—",
      comparison: "دیروز",
      sparkline: makeSparkline(Math.max(kpis.todaysVisits, 5)),
    },
    {
      title: "تماس‌های امروز",
      value: formatNumber(kpis.callsToday),
      icon: PhoneIcon,
      color: "violet" as MetricColor,
      trend: kpis.callsToday > 0 ? ("up" as const) : ("flat" as const),
      trendValue: kpis.callsToday > 0 ? "+۵٫۴٪" : "—",
      comparison: "دیروز",
      sparkline: makeSparkline(Math.max(kpis.callsToday, 10)),
    },
    {
      title: "جلسات این هفته",
      value: formatNumber(kpis.meetingsThisWeek),
      icon: WalletIcon,
      color: "cyan" as MetricColor,
      trend: "up" as const,
      trendValue: "+۲٪",
      comparison: "هفته گذشته",
      sparkline: makeSparkline(Math.max(kpis.meetingsThisWeek, 8)),
    },
    {
      title: "نرخ تبدیل",
      value: formatPercent(kpis.conversionRate),
      icon: TrendingUpIcon,
      color: "rose" as MetricColor,
      trend: kpis.conversionRate >= 20 ? ("up" as const) : ("down" as const),
      trendValue: kpis.conversionRate >= 20 ? "+۱٫۸٪" : "-۰٫۶٪",
      comparison: "ماه گذشته",
      sparkline: makeSparkline(Math.round(kpis.conversionRate)),
    },
  ];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6"
    >
      {metrics.map((m) => (
        <motion.div key={m.title} variants={item}>
          <MetricCard
            title={m.title}
            value={m.value}
            icon={m.icon}
            color={m.color}
            trend={m.trend}
            trendValue={m.trendValue}
            comparison={m.comparison}
            sparkline={m.sparkline}
            sparklineColor={m.color === "default" ? "slate" : (m.color as never)}
            className="h-full"
          />
        </motion.div>
      ))}
    </motion.div>
  );
}
