"use client";

/**
 * AMLAK CRM — useDashboardData
 * ----------------------------
 * Locked KPI cards come from GET /api/v1/reports/kpi (Jalali month).
 * Activity / customer / property lists are operational only (recents, heatmap,
 * follow-up cue, team pulse) and are never used to invent KPI totals.
 */

import * as React from "react";
import { reportRangeBounds } from "@/modules/reports/report-range";

import { canViewOrgReports } from "@/lib/crm-access";
import * as activityService from "@/services/activity-service";
import * as customerService from "@/services/customer-service";
import { getKpi } from "@/services/kpi-service";
import * as propertyService from "@/services/property-service";
import * as userService from "@/services/user-service";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import {
  DealType,
  PermissionAction,
  PermissionModule,
  UserRole,
} from "@/types";
import type { Activity, Customer, KpiResponse, Property, User } from "@/types";

/* ----------------------------------------------------------------------------
 * Derived data shapes (HeatmapCell + leftover analytics re-exports)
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
  /** Counts keyed by ActivityType for the slot tooltip. */
  byType?: Record<string, number>;
}

export interface ConsultantRanking {
  id: string;
  name: string;
  avatar: string | undefined;
  activities: number;
  registeredProperties: number;
  closedDeals: number;
  participationDeals: number;
}

export interface ClosedDealTotals {
  count: number;
  volume: number;
  participationCount: number;
  participationVolume: number;
}

export interface DashboardData {
  loading: boolean;
  kpiLoading: boolean;
  listsLoading: boolean;
  error: string | null;
  kpi: KpiResponse | null;
  activities: Activity[];
  users: User[];
  heatmap: HeatmapCell[];
  leaderboard: ConsultantRanking[];
  recentActivities: Activity[];
  recentCustomers: Customer[];
  recentProperties: Property[];
  customerNameById: Record<string, string>;
}

/* ----------------------------------------------------------------------------
 * Helpers
 * -------------------------------------------------------------------------- */

export function closedDealTotals(kpi: KpiResponse | null): ClosedDealTotals {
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

export function buildConsultantLeaderboard(
  kpi: KpiResponse | null,
  users: User[],
): ConsultantRanking[] {
  if (!kpi || kpi.scope !== "org") return [];

  const names = new Map(users.map((u) => [u.id, u]));
  const activities = new Map<string, number>();
  for (const row of kpi.activitiesByConsultant ?? []) {
    activities.set(row.consultantId, (activities.get(row.consultantId) ?? 0) + row.count);
  }

  const properties = new Map<string, number>();
  for (const row of kpi.propertiesRegistered.byConsultant ?? []) {
    properties.set(row.consultantId, (properties.get(row.consultantId) ?? 0) + row.count);
  }

  const deals = new Map<string, number>();
  const participation = new Map<string, number>();
  for (const row of kpi.closedDeals.byConsultant ?? []) {
    if (row.type === DealType.PARTICIPATION) {
      participation.set(row.consultantId, (participation.get(row.consultantId) ?? 0) + row.count);
      continue;
    }
    deals.set(row.consultantId, (deals.get(row.consultantId) ?? 0) + row.count);
  }

  const withActivity = new Set<string>([
    ...activities.keys(),
    ...properties.keys(),
    ...deals.keys(),
    ...participation.keys(),
  ]);

  const ids = new Set<string>(withActivity);
  for (const user of users) {
    if (user.role === UserRole.CONSULTANT || user.role === UserRole.MANAGER) {
      ids.add(user.id);
    }
  }

  return [...ids]
    .map((id) => {
      const user = names.get(id);
      return {
        id,
        name: user?.name ?? "کارشناس",
        avatar: user?.avatar,
        activities: activities.get(id) ?? 0,
        registeredProperties: properties.get(id) ?? 0,
        closedDeals: deals.get(id) ?? 0,
        participationDeals: participation.get(id) ?? 0,
      };
    })
    .sort(
      (a, b) =>
        b.closedDeals - a.closedDeals ||
        b.activities - a.activities ||
        b.registeredProperties - a.registeredProperties,
    );
}

function computeHeatmap(activities: Activity[], now: Date): HeatmapCell[] {
  const days = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
  const dayShift = [6, 0, 1, 2, 3, 4, 5]; // JS getDay() -> Iranian week index
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - 60);
  const buckets = new Map<string, { value: number; byType: Record<string, number> }>();
  for (const a of activities) {
    const d = new Date(a.scheduledAt);
    if (d < cutoff) continue;
    const day = days[dayShift[d.getDay()]];
    const hour = d.getHours();
    const k = `${day}-${hour}`;
    const cur = buckets.get(k) ?? { value: 0, byType: {} };
    cur.value += 1;
    cur.byType[a.type] = (cur.byType[a.type] ?? 0) + 1;
    buckets.set(k, cur);
  }
  const cells: HeatmapCell[] = [];
  for (const day of days) {
    for (let hour = 8; hour <= 20; hour++) {
      const bucket = buckets.get(`${day}-${hour}`);
      cells.push({
        day,
        hour,
        value: bucket?.value ?? 0,
        byType: bucket?.byType ?? {},
      });
    }
  }
  return cells;
}

async function resolveCustomerNames(
  recentCustomers: Customer[],
  recentActivities: Activity[],
): Promise<Record<string, string>> {
  const customerNameById: Record<string, string> = {};
  for (const c of recentCustomers) customerNameById[c.id] = c.name;

  const missing = [
    ...new Set(
      recentActivities
        .map((a) => a.customerId)
        .filter((id): id is string => Boolean(id) && !customerNameById[id]),
    ),
  ];
  if (missing.length === 0) return customerNameById;

  const extras = await Promise.all(missing.map((id) => customerService.getCustomerById(id)));
  for (const c of extras) {
    if (c) customerNameById[c.id] = c.name;
  }
  return customerNameById;
}

/* ----------------------------------------------------------------------------
 * Hook
 * -------------------------------------------------------------------------- */

export function useDashboardData(rangePreset: string = "month"): DashboardData {
  const currentUser = useUserStore((s) => s.currentUser);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canViewOrg = canViewOrgReports(
    currentUser?.role,
    hasPermission(PermissionModule.REPORTS, PermissionAction.VIEW_ORG),
  );

  const [kpiLoading, setKpiLoading] = React.useState(true);
  const [listsLoading, setListsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [kpi, setKpi] = React.useState<KpiResponse | null>(null);
  const [lists, setLists] = React.useState<Omit<
    DashboardData,
    "loading" | "kpiLoading" | "listsLoading" | "error" | "kpi"
  > | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const { from, to } = reportRangeBounds(rangePreset);

    async function loadKpi(): Promise<void> {
      setKpiLoading(true);
      try {
        const res = await getKpi({ from, to });
        if (cancelled) return;
        setKpi(res);
      } catch (err) {
        if (!cancelled) {
          setKpi(null);
          setError((prev) => prev ?? (err instanceof Error ? err.message : "بارگذاری شاخص‌ها ناموفق بود"));
        }
      } finally {
        if (!cancelled) setKpiLoading(false);
      }
    }

    void loadKpi();

    return () => {
      cancelled = true;
    };
  }, [rangePreset]);

  React.useEffect(() => {
    let cancelled = false;
    const now = new Date();

    async function loadLists(): Promise<void> {
      setListsLoading(true);
      try {
        const [activitiesRes, customersRes, propertiesRes, users] = await Promise.all([
          activityService.getActivities({
            page: 1,
            limit: 1000,
            sortBy: "scheduledAt",
            sortOrder: "desc",
          }),
          customerService.getCustomers({
            page: 1,
            limit: 5,
            sortBy: "createdAt",
            sortOrder: "desc",
          }),
          propertyService.getProperties({
            page: 1,
            limit: 4,
            sortBy: "createdAt",
            sortOrder: "desc",
          }),
          canViewOrg
            ? userService.getActiveUsers().catch(() => [] as User[])
            : Promise.resolve([] as User[]),
        ]);

        if (cancelled) return;

        const activities = activitiesRes.data;
        const recentCustomers = customersRes.data;
        const recentProperties = propertiesRes.data;
        const recentActivities = activities.slice(0, 8);
        const customerNameById = await resolveCustomerNames(recentCustomers, recentActivities);
        if (cancelled) return;

        setLists({
          activities,
          users,
          heatmap: computeHeatmap(activities, now),
          leaderboard: [],
          recentActivities,
          recentCustomers,
          recentProperties,
          customerNameById,
        });
      } catch (err) {
        if (!cancelled) {
          setError((prev) => prev ?? (err instanceof Error ? err.message : "بارگذاری داشبورد ناموفق بود"));
        }
      } finally {
        if (!cancelled) setListsLoading(false);
      }
    }

    void loadLists();

    return () => {
      cancelled = true;
    };
  }, [canViewOrg]);

  const leaderboard = React.useMemo(
    () => (canViewOrg ? buildConsultantLeaderboard(kpi, lists?.users ?? []) : []),
    [canViewOrg, kpi, lists?.users],
  );

  return {
    loading: kpiLoading || listsLoading,
    kpiLoading,
    listsLoading,
    error,
    kpi,
    ...(lists ?? emptyLists),
    leaderboard,
  };
}

const emptyLists: Omit<
  DashboardData,
  "loading" | "kpiLoading" | "listsLoading" | "error" | "kpi" | "leaderboard"
> = {
  activities: [],
  users: [],
  heatmap: [],
  recentActivities: [],
  recentCustomers: [],
  recentProperties: [],
  customerNameById: {},
};
