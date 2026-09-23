/**
 * AMLAK CRM — Dashboard Store (Zustand)
 * -------------------------------------
 * Aggregates metrics and chart datasets across all domains by calling the
 * service layer. Re-computation is triggered via `fetchDashboard()`.
 *
 * Upcoming follow-up counts come from real Activity records (pending,
 * scheduled from start of today onward) — not the legacy mock FollowUp JSON.
 */

import { create } from "zustand";

import type { Activity, Customer, Lead, Property } from "@/types";
import {
  ActivityStatus,
  ActivityType,
  CustomerRole,
  FollowUpStatus,
  PropertyStatus,
  PropertyType,
} from "@/types";
import * as activityService from "@/services/activity-service";
import * as customerService from "@/services/customer-service";
import * as leadService from "@/services/lead-service";
import * as propertyService from "@/services/property-service";

/** Top-level KPI counts. */
export interface DashboardMetrics {
  totalCustomers: number;
  totalProperties: number;
  availableProperties: number;
  soldProperties: number;
  rentedProperties: number;
  pendingActivities: number;
  upcomingFollowUps: number;
  totalPortfolioValue: number;
}

/** A labelled numeric series entry for charts. */
export interface ChartSeriesPoint {
  label: string;
  value: number;
}

/** Aggregated chart datasets. */
export interface DashboardChartData {
  customersByType: ChartSeriesPoint[];
  propertiesByStatus: ChartSeriesPoint[];
  propertiesByType: ChartSeriesPoint[];
  customersByStatus: ChartSeriesPoint[];
  activitiesByType: ChartSeriesPoint[];
}

interface DashboardState {
  metrics: DashboardMetrics;
  chartData: DashboardChartData;
  loading: boolean;
  error: string | null;
  lastFetched: string | null;
  fetchDashboard: () => Promise<void>;
}

const emptyMetrics: DashboardMetrics = {
  totalCustomers: 0,
  totalProperties: 0,
  availableProperties: 0,
  soldProperties: 0,
  rentedProperties: 0,
  pendingActivities: 0,
  upcomingFollowUps: 0,
  totalPortfolioValue: 0,
};

const emptyChartData: DashboardChartData = {
  customersByType: [],
  propertiesByStatus: [],
  propertiesByType: [],
  customersByStatus: [],
  activitiesByType: [],
};

/** Count records grouped by the value of a given key. */
function groupByValue<T extends object>(
  records: T[],
  key: keyof T,
  labelMap?: Record<string, string>,
): ChartSeriesPoint[] {
  const counts = new Map<string, number>();
  for (const record of records) {
    const value = String((record as Record<string, unknown>)[key as string]);
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([k, value]) => ({
    label: labelMap?.[k] ?? k,
    value,
  }));
}

/** Count multi-role membership (one customer can contribute to multiple buckets). */
function groupByRoles(
  customers: Customer[],
  labelMap: Record<string, string>,
): ChartSeriesPoint[] {
  const counts = new Map<string, number>();
  for (const customer of customers) {
    for (const role of customer.roles) {
      counts.set(role, (counts.get(role) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries()).map(([k, value]) => ({
    label: labelMap[k] ?? k,
    value,
  }));
}

function startOfLocalDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Pending activities scheduled from start of today onward (truthful upcoming). */
function countUpcomingActivities(activities: Activity[], now: Date): number {
  const start = startOfLocalDay(now).getTime();
  return activities.filter(
    (a) =>
      a.status === ActivityStatus.PENDING &&
      new Date(a.scheduledAt).getTime() >= start,
  ).length;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  metrics: emptyMetrics,
  chartData: emptyChartData,
  loading: false,
  error: null,
  lastFetched: null,

  async fetchDashboard() {
    set({ loading: true, error: null });
    try {
      const customers = await customerService.getAllCustomers();
      const properties = await propertyService.getProperties({
        page: 1,
        limit: 1000,
      });
      const activities = await activityService.getActivities({
        page: 1,
        limit: 1000,
        sortBy: "scheduledAt",
        sortOrder: "desc",
      });
      const leadsRes = await leadService.getLeads({ page: 1, limit: 1000 });

      const allProperties = properties.data as Property[];
      const allActivities = activities.data as Activity[];
      const leads = leadsRes.data as Lead[];
      const now = new Date();

      const metrics: DashboardMetrics = {
        totalCustomers: customers.length,
        totalProperties: allProperties.length,
        availableProperties: allProperties.filter(
          (p) => p.status === PropertyStatus.AVAILABLE,
        ).length,
        soldProperties: allProperties.filter(
          (p) => p.status === PropertyStatus.SOLD,
        ).length,
        rentedProperties: allProperties.filter(
          (p) => p.status === PropertyStatus.RENTED,
        ).length,
        pendingActivities: allActivities.filter(
          (a) => a.status === ActivityStatus.PENDING,
        ).length,
        upcomingFollowUps: countUpcomingActivities(allActivities, now),
        totalPortfolioValue: allProperties.reduce(
          (sum, p) => sum + (p.price || 0),
          0,
        ),
      };

      const chartData: DashboardChartData = {
        customersByType: groupByRoles(customers, customerRoleLabels),
        propertiesByStatus: groupByValue(
          allProperties,
          "status",
          propertyStatusLabels,
        ),
        propertiesByType: groupByValue(
          allProperties,
          "propertyType",
          propertyTypeLabels,
        ),
        customersByStatus: groupByValue(leads, "stage", followUpStatusLabels),
        activitiesByType: groupByValue(
          allActivities,
          "type",
          activityTypeLabels,
        ),
      };

      set({
        metrics,
        chartData,
        loading: false,
        lastFetched: new Date().toISOString(),
      });
    } catch (err) {
      set({
        loading: false,
        error:
          err instanceof Error ? err.message : "Failed to load dashboard data",
      });
    }
  },
}));

/* Label maps kept local to avoid coupling the store to the constants module. */
const customerRoleLabels: Record<string, string> = {
  [CustomerRole.BUYER]: "خریدار",
  [CustomerRole.SELLER]: "فروشنده",
  [CustomerRole.TENANT]: "مستأجر",
  [CustomerRole.LANDLORD]: "مؤجر",
  [CustomerRole.INVESTOR]: "سرمایه‌گذار",
  [CustomerRole.PARTICIPATION_PARTNER]: "شریک مشارکت",
};

const propertyStatusLabels: Record<string, string> = {
  [PropertyStatus.AVAILABLE]: "موجود",
  [PropertyStatus.RESERVED]: "رزرو شده",
  [PropertyStatus.SOLD]: "فروخته شده",
  [PropertyStatus.RENTED]: "اجاره داده شده",
};

const propertyTypeLabels: Record<string, string> = {
  [PropertyType.APARTMENT]: "آپارتمان",
  [PropertyType.HOUSE]: "خانه",
  [PropertyType.VILLA]: "ویلا",
  [PropertyType.OFFICE]: "اداری",
  [PropertyType.SHOP]: "مغازه",
  [PropertyType.LAND]: "زمین",
};

const followUpStatusLabels: Record<string, string> = {
  [FollowUpStatus.NEW]: "جدید",
  [FollowUpStatus.CONTACTED]: "تماس گرفته شد",
  [FollowUpStatus.INTERESTED]: "علاقه‌مند",
  [FollowUpStatus.NEGOTIATION]: "در حال مذاکره",
  [FollowUpStatus.CLOSED]: "بسته شد",
  [FollowUpStatus.LOST]: "از دست رفت",
};

const activityTypeLabels: Record<string, string> = {
  [ActivityType.CALL]: "تماس",
  [ActivityType.MEETING]: "جلسه",
  [ActivityType.VISIT]: "بازدید",
  [ActivityType.REMINDER]: "یادآور",
  [ActivityType.NOTE]: "یادداشت",
  [ActivityType.EMAIL]: "ایمیل",
  [ActivityType.WHATSAPP]: "واتساپ",
};
