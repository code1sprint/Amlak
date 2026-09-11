"use client";

/**
 * AMLAK CRM — useDashboardData
 * ----------------------------
 * Aggregates every dataset the dashboard needs from the service layer and
 * derives KPIs + chart-ready data. Centralising this keeps the page lean and
 * ensures a single loading boundary for the whole screen.
 */

import * as React from "react";

import * as activityService from "@/services/activity-service";
import * as customerService from "@/services/customer-service";
import * as leadService from "@/services/lead-service";
import * as propertyService from "@/services/property-service";
import * as userService from "@/services/user-service";
import {
  ActivityStatus,
  ActivityType,
  CustomerRole,
  FollowUpStatus,
  PropertyStatus,
} from "@/types";
import type { Activity, Customer, Lead, Property, User } from "@/types";

/* ----------------------------------------------------------------------------
 * Derived data shapes
 * -------------------------------------------------------------------------- */

export interface SalesTrendPoint {
  month: string;
  leads: number;
  sales: number;
}

export interface CategoryDatum {
  name: string;
  value: number;
}

export interface MonthlyActivityPoint {
  month: string;
  call: number;
  meeting: number;
  visit: number;
  other: number;
}

export interface HeatmapCell {
  day: string;
  hour: number;
  value: number;
}

export interface ConsultantRanking {
  id: string;
  name: string;
  avatar: string | undefined;
  registeredProperties: number;
  closedDeals: number;
  totalCustomers: number;
  conversionRate: number;
  trend: "up" | "down" | "flat";
}

export interface DashboardKpis {
  totalCustomers: number;
  totalProperties: number;
  todaysVisits: number;
  callsToday: number;
  meetingsThisWeek: number;
  conversionRate: number;
}

export interface DashboardData {
  loading: boolean;
  error: string | null;
  customers: Customer[];
  properties: Property[];
  activities: Activity[];
  users: User[];
  kpis: DashboardKpis;
  salesTrend: SalesTrendPoint[];
  customerTypeDistribution: CategoryDatum[];
  propertyStatusDistribution: CategoryDatum[];
  monthlyActivity: MonthlyActivityPoint[];
  heatmap: HeatmapCell[];
  leaderboard: ConsultantRanking[];
  recentActivities: Activity[];
  recentCustomers: Customer[];
  recentProperties: Property[];
  /** Quick lookup maps for resolving names in feed components. */
  customerNameById: Record<string, string>;
}

/* ----------------------------------------------------------------------------
 * Helpers
 * -------------------------------------------------------------------------- */

const ALL_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameDay(a: Date, b: Date): boolean {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

function isThisWeek(date: Date, now: Date): boolean {
  const day = now.getDay(); // 0 = Sunday
  const weekStart = startOfDay(new Date(now));
  weekStart.setDate(now.getDate() - day);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);
  const t = date.getTime();
  return t >= weekStart.getTime() && t < weekEnd.getTime();
}

/** Build the last `count` month buckets ending at the current month. */
function lastNMonthKeys(now: Date, count: number): { key: string; label: string }[] {
  const keys: { key: string; label: string }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: ALL_MONTHS[d.getMonth()] });
  }
  return keys;
}

/* ----------------------------------------------------------------------------
 * Pure derivation functions
 * -------------------------------------------------------------------------- */

function computeSalesTrend(
  leads: Lead[],
  now: Date,
  months = 6,
): SalesTrendPoint[] {
  const keys = lastNMonthKeys(now, months);
  return keys.map(({ key, label }) => {
    const monthLeads = leads.filter((l) => {
      const d = new Date(l.createdAt);
      return `${d.getFullYear()}-${d.getMonth()}` === key;
    }).length;
    const sales = leads.filter((l) => {
      if (l.stage !== FollowUpStatus.CLOSED) return false;
      const d = new Date(l.closedAt ?? l.updatedAt);
      return `${d.getFullYear()}-${d.getMonth()}` === key;
    }).length;
    return { month: label, leads: monthLeads, sales };
  });
}

function computeCustomerTypeDistribution(customers: Customer[]): CategoryDatum[] {
  const order: CustomerRole[] = [
    CustomerRole.BUYER,
    CustomerRole.SELLER,
    CustomerRole.TENANT,
    CustomerRole.LANDLORD,
    CustomerRole.INVESTOR,
    CustomerRole.PARTICIPATION_PARTNER,
  ];
  return order
    .map((type) => ({
      name: type,
      value: customers.filter((c) => c.roles.includes(type)).length,
    }))
    .filter((d) => d.value > 0);
}

function computePropertyStatusDistribution(properties: Property[]): CategoryDatum[] {
  const order: PropertyStatus[] = [
    PropertyStatus.AVAILABLE,
    PropertyStatus.RESERVED,
    PropertyStatus.SOLD,
    PropertyStatus.RENTED,
  ];
  return order.map((status) => ({
    name: status,
    value: properties.filter((p) => p.status === status).length,
  }));
}

function computeMonthlyActivity(activities: Activity[], now: Date, months = 6): MonthlyActivityPoint[] {
  const keys = lastNMonthKeys(now, months);
  return keys.map(({ key, label }) => {
    const inMonth = activities.filter((a) => {
      const d = new Date(a.scheduledAt);
      return `${d.getFullYear()}-${d.getMonth()}` === key;
    });
    return {
      month: label,
      call: inMonth.filter((a) => a.type === ActivityType.CALL).length,
      meeting: inMonth.filter((a) => a.type === ActivityType.MEETING).length,
      visit: inMonth.filter((a) => a.type === ActivityType.VISIT).length,
      other: inMonth.filter((a) =>
        a.type !== ActivityType.CALL &&
        a.type !== ActivityType.MEETING &&
        a.type !== ActivityType.VISIT,
      ).length,
    };
  });
}

function computeHeatmap(activities: Activity[], now: Date): HeatmapCell[] {
  const days = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
  const dayShift = [6, 0, 1, 2, 3, 4, 5]; // JS getDay() -> Iranian week index
  // last 60 days
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - 60);
  const buckets = new Map<string, number>();
  for (const a of activities) {
    const d = new Date(a.scheduledAt);
    if (d < cutoff) continue;
    const day = days[dayShift[d.getDay()]];
    const hour = d.getHours();
    const k = `${day}-${hour}`;
    buckets.set(k, (buckets.get(k) ?? 0) + 1);
  }
  const cells: HeatmapCell[] = [];
  for (const day of days) {
    for (let hour = 8; hour <= 20; hour++) {
      cells.push({ day, hour, value: buckets.get(`${day}-${hour}`) ?? 0 });
    }
  }
  return cells;
}

function computeLeaderboard(
  users: User[],
  customers: Customer[],
  properties: Property[],
  activities: Activity[],
  leads: Lead[],
): ConsultantRanking[] {
  const consultants = users.filter(
    (u) => u.isActive && (u.role === "CONSULTANT" || u.role === "MANAGER"),
  );

  const rows = consultants.map((u) => {
    const assignedCustomers = customers.filter((c) => c.assignedConsultantId === u.id);
    const closedDeals = leads.filter(
      (l) => l.assignedConsultantId === u.id && l.stage === FollowUpStatus.CLOSED,
    ).length;
    const registeredProperties = properties.filter((p) => p.consultantId === u.id).length;
    const conversionRate = assignedCustomers.length
      ? (closedDeals / Math.max(assignedCustomers.length, 1)) * 100
      : 0;

    // Trend heuristic: did closed deals grow in the last 30 days vs prior 30?
    const now = Date.now();
    const recent = activities.filter(
      (a) => a.consultantId === u.id && a.status === ActivityStatus.COMPLETED,
    );
    const recent30 = recent.filter(
      (a) => now - new Date(a.completedAt ?? a.scheduledAt).getTime() <= 30 * 86_400_000,
    ).length;
    const prior30 = recent.filter((a) => {
      const t = new Date(a.completedAt ?? a.scheduledAt).getTime();
      return t > now - 60 * 86_400_000 && t <= now - 30 * 86_400_000;
    }).length;
    const trend: ConsultantRanking["trend"] =
      recent30 > prior30 ? "up" : recent30 < prior30 ? "down" : "flat";

    return {
      id: u.id,
      name: u.name,
      avatar: u.avatar,
      registeredProperties,
      closedDeals,
      totalCustomers: assignedCustomers.length,
      conversionRate,
      trend,
    };
  });

  return rows.sort((a, b) => b.closedDeals - a.closedDeals || b.conversionRate - a.conversionRate);
}

/* ----------------------------------------------------------------------------
 * Hook
 * -------------------------------------------------------------------------- */

export function useDashboardData(): DashboardData {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<Omit<DashboardData, "loading" | "error"> | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const [customersRes, propertiesRes, activitiesRes, leadsRes, users] = await Promise.all([
          customerService.getCustomers({ page: 1, limit: 1000, sortBy: "createdAt", sortOrder: "desc" }),
          propertyService.getProperties({ page: 1, limit: 1000, sortBy: "createdAt", sortOrder: "desc" }),
          activityService.getActivities({ page: 1, limit: 1000, sortBy: "scheduledAt", sortOrder: "desc" }),
          leadService.getLeads({ page: 1, limit: 1000, sortBy: "createdAt", sortOrder: "desc" }),
          userService
            .getUsers({ page: 1, limit: 1000, sortBy: "name", sortOrder: "asc" })
            .then((res) => res.data)
            .catch(() => [] as User[]),
        ]);

        if (cancelled) return;

        const customers = customersRes.data;
        const properties = propertiesRes.data;
        const activities = activitiesRes.data;
        const leads = leadsRes.data;
        const now = new Date();

        const customerNameById: Record<string, string> = {};
        for (const c of customers) customerNameById[c.id] = c.name;

        const closedLeads = leads.filter(
          (l) => l.stage === FollowUpStatus.CLOSED,
        ).length;
        const conversionRate = leads.length
          ? (closedLeads / leads.length) * 100
          : 0;

        const todaysVisits = activities.filter(
          (a) => a.type === ActivityType.VISIT && isSameDay(new Date(a.scheduledAt), now),
        ).length;
        const callsToday = activities.filter(
          (a) => a.type === ActivityType.CALL && isSameDay(new Date(a.scheduledAt), now),
        ).length;
        const meetingsThisWeek = activities.filter(
          (a) => a.type === ActivityType.MEETING && isThisWeek(new Date(a.scheduledAt), now),
        ).length;

        setData({
          customers,
          properties,
          activities,
          users,
          customerNameById,
          kpis: {
            totalCustomers: customers.length,
            totalProperties: properties.length,
            todaysVisits,
            callsToday,
            meetingsThisWeek,
            conversionRate,
          },
          salesTrend: computeSalesTrend(leads, now),
          customerTypeDistribution: computeCustomerTypeDistribution(customers),
          propertyStatusDistribution: computePropertyStatusDistribution(properties),
          monthlyActivity: computeMonthlyActivity(activities, now),
          heatmap: computeHeatmap(activities, now),
          leaderboard: computeLeaderboard(users, customers, properties, activities, leads),
          recentActivities: activities.slice(0, 8),
          recentCustomers: customers.slice(0, 5),
          recentProperties: properties.slice(0, 4),
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard data");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { loading, error, ...(data ?? emptyData) };
}

const emptyData: Omit<DashboardData, "loading" | "error"> = {
  customers: [],
  properties: [],
  activities: [],
  users: [],
  customerNameById: {},
  kpis: {
    totalCustomers: 0,
    totalProperties: 0,
    todaysVisits: 0,
    callsToday: 0,
    meetingsThisWeek: 0,
    conversionRate: 0,
  },
  salesTrend: [],
  customerTypeDistribution: [],
  propertyStatusDistribution: [],
  monthlyActivity: [],
  heatmap: [],
  leaderboard: [],
  recentActivities: [],
  recentCustomers: [],
  recentProperties: [],
};
