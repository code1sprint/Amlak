"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Building2,
  LayoutDashboard,
  Users,
  MapPin,
  BellRing,
  Search,
  TrendingUp,
  TrendingDown,
  Wallet,
  House,
  BadgeCheck,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { MiniAreaChart, MiniDonut, Sparkline } from "@/components/landing/mockup/charts";

/* -------------------------------------------------------------------------- */
/*  Shared mock atoms                                                          */
/* -------------------------------------------------------------------------- */

function WindowChrome({ label = "amlak.crm/dashboard" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
      <div className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-rose-400/80" />
        <span className="size-2.5 rounded-full bg-amber-400/80" />
        <span className="size-2.5 rounded-full bg-emerald-400/80" />
      </div>
      <div className="mx-auto flex h-6 w-1/2 items-center justify-center gap-2 rounded-md bg-muted/70 text-[10px] text-muted-foreground">
        <span className="size-2.5 rounded-full bg-muted-foreground/30" />
        {label}
      </div>
    </div>
  );
}

function SidebarRail() {
  const icons = [LayoutDashboard, Users, Building2, MapPin, BellRing, Search];
  return (
    <div className="hidden w-12 shrink-0 flex-col items-center gap-1 border-e border-border/60 py-3 sm:flex">
      <span className="mb-2 flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Building2 className="size-4" />
      </span>
      {icons.map((Icon, i) => (
        <span
          key={i}
          className={cn(
            "flex size-9 items-center justify-center rounded-lg text-muted-foreground",
            i === 0 && "bg-muted text-foreground",
          )}
        >
          <Icon className="size-4" />
        </span>
      ))}
    </div>
  );
}

function MockKpi({
  label,
  value,
  delta,
  up = true,
  color = "var(--chart-blue)",
  spark,
  icon: Icon,
}: {
  label: string;
  value: string;
  delta: string;
  up?: boolean;
  color?: string;
  spark: number[];
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
      <div className="flex items-center justify-between">
        <span className="flex size-7 items-center justify-center rounded-lg" style={{ background: `color-mix(in oklab, ${color} 14%, transparent)`, color }}>
          <Icon className="size-3.5" />
        </span>
        <span className={cn("flex items-center gap-0.5 text-[10px] font-medium", up ? "text-emerald-500" : "text-rose-500")}>
          {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
          {delta}
        </span>
      </div>
      <p className="mt-2 text-lg font-bold leading-none text-foreground">{value}</p>
      <p className="mt-1 text-[10px] text-muted-foreground">{label}</p>
      <div className="mt-1.5 h-6 opacity-80">
        <Sparkline values={spark} color={color} height={24} />
      </div>
    </div>
  );
}

function PropertyRow({
  title,
  area,
  price,
  status,
  statusColor,
}: {
  title: string;
  area: string;
  price: string;
  status: string;
  statusColor: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg px-2 py-1.5">
      <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <House className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-foreground">{title}</p>
        <p className="truncate text-[10px] text-muted-foreground">{area}</p>
      </div>
      <div className="text-end">
        <p className="text-xs font-semibold text-foreground">{price}</p>
        <span className="inline-block rounded-full px-1.5 py-0.5 text-[9px] font-medium" style={{ background: `color-mix(in oklab, ${statusColor} 16%, transparent)`, color: statusColor }}>
          {status}
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  The full dashboard window                                                  */
/* -------------------------------------------------------------------------- */
export function DashboardMockup({ className }: { className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-2xl bg-background ring-1 ring-foreground/10 shadow-2xl shadow-black/10", className)}>
      <WindowChrome />
      <div className="flex">
        <SidebarRail />
        <div className="min-w-0 flex-1 space-y-3 p-3">
          {/* KPI row */}
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <MockKpi label="سرنخ‌های جدید" value="۱٬۲۴۸" delta="۱۲٪" color="var(--chart-blue)" spark={[4, 6, 5, 8, 7, 10, 12]} icon={Users} />
            <MockKpi label="معاملات بسته" value="۳۲۴" delta="۸٪" color="var(--chart-emerald)" spark={[2, 3, 3, 5, 6, 5, 7]} icon={BadgeCheck} />
            <MockKpi label="املاک فعال" value="۸۹۲" delta="۵٪" color="var(--chart-violet)" spark={[5, 4, 6, 6, 8, 7, 9]} icon={Building2} />
            <MockKpi label="درآمد ماه" value="۴٫۲میلیارد" delta="۳٪" up={false} color="var(--chart-amber)" spark={[8, 7, 9, 6, 7, 5, 6]} icon={Wallet} />
          </div>

          {/* Chart + donut */}
          <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-3">
            <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10 lg:col-span-2">
              <div className="mb-1.5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-foreground">روند فروش و سرنخ‌ها</p>
                  <p className="text-[10px] text-muted-foreground">۶ ماه اخیر</p>
                </div>
                <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-[var(--chart-blue)]" /> سرنخ</span>
                  <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-[var(--chart-emerald)]" /> فروش</span>
                </div>
              </div>
              <div className="h-28">
                <MiniAreaChart values={[12, 18, 15, 24, 22, 30, 28, 36]} color="var(--chart-blue)" height={112} />
              </div>
            </div>
            <div className="flex flex-col items-center justify-center rounded-xl bg-card p-3 ring-1 ring-foreground/10">
              <p className="mb-1 self-start text-xs font-semibold text-foreground">نوع مشتریان</p>
              <MiniDonut
                size={104}
                thickness={12}
                segments={[
                  { value: 42, color: "var(--chart-blue)" },
                  { value: 28, color: "var(--chart-violet)" },
                  { value: 18, color: "var(--chart-emerald)" },
                  { value: 12, color: "var(--chart-amber)" },
                ]}
              />
              <div className="mt-1 grid w-full grid-cols-2 gap-1 text-[9px] text-muted-foreground">
                <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-[var(--chart-blue)]" /> خریدار</span>
                <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-[var(--chart-violet)]" /> فروشنده</span>
                <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-[var(--chart-emerald)]" /> مستأجر</span>
                <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-[var(--chart-amber)]" /> سرمایه‌گذار</span>
              </div>
            </div>
          </div>

          {/* Recent properties */}
          <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
            <p className="mb-1 text-xs font-semibold text-foreground">املاک اخیر</p>
            <div className="space-y-0.5">
              <PropertyRow title="آپارتمان لوکس — سعادت‌آباد" area="تهران · ۱۲۰ متر · ۳ خواب" price="۹٫۵ میلیارد" status="موجود" statusColor="var(--chart-emerald)" />
              <PropertyRow title="ویلایی مدرن — نیاوران" area="تهران · ۳۵۰ متر · باغ" price="۲۸ میلیارد" status="رزرو" statusColor="var(--chart-amber)" />
              <PropertyRow title="دفتر کار — میرداماد" area="تهران · ۸۰ متر" price="۱۲۰ میلیون/ماه" status="اجاره" statusColor="var(--chart-blue)" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Floating accent widgets (composed around the window in the hero)          */
/* -------------------------------------------------------------------------- */
export function FloatingWidget({
  children,
  className,
  float = "animate-landing-float",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  float?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
      className={cn("absolute z-20", className)}
    >
      <div className={float}>{children}</div>
    </motion.div>
  );
}

/** Compact analytics badge that floats beside the dashboard. */
export function AnalyticsBadge({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-2xl bg-card/90 p-3.5 ring-1 ring-foreground/10 shadow-xl backdrop-blur-md", className)}>
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-xl" style={{ background: "color-mix(in oklab, var(--chart-emerald) 14%, transparent)", color: "var(--chart-emerald)" }}>
          <TrendingUp className="size-4.5" />
        </span>
        <div>
          <p className="text-[10px] text-muted-foreground">نرخ تبدیل این ماه</p>
          <p className="text-base font-bold text-foreground">+۲۴٫۸٪</p>
        </div>
      </div>
      <div className="mt-2 h-8">
        <Sparkline values={[3, 4, 3, 5, 6, 5, 7, 8]} color="var(--chart-emerald)" height={32} />
      </div>
    </div>
  );
}

/** Floating live-activity notification chip. */
export function ActivityChip({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5 rounded-2xl bg-card/90 px-3.5 py-2.5 ring-1 ring-foreground/10 shadow-xl backdrop-blur-md", className)}>
      <span className="relative flex size-8 items-center justify-center rounded-full" style={{ background: "color-mix(in oklab, var(--chart-blue) 14%, transparent)", color: "var(--chart-blue)" }}>
        <BellRing className="size-4" />
        <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-[var(--chart-rose)] ring-2 ring-card" />
      </span>
      <div className="pe-1">
        <p className="text-xs font-medium text-foreground">پیگیری جدید ثبت شد</p>
        <p className="text-[10px] text-muted-foreground">همین الان · مشتری: آقای رضایی</p>
      </div>
    </div>
  );
}
