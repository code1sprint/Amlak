/**
 * AMLAK CRM — Activity Store (Zustand)
 * ------------------------------------
 * UI state for the Activities timeline, supporting filtering by customer,
 * status, and type. List queries use server from/to/status params and a
 * higher limit so calendar and overdue stats are not truncated early.
 */

import { create } from "zustand";

import type {
  Activity,
  ActivityStatus,
  ActivityType,
  CreateActivityInput,
  QueryParams,
  UpdateActivityInput,
} from "@/types";
import * as activityService from "@/services/activity-service";

/** Max page size the activities API accepts (see Backend repository List). */
export const ACTIVITY_LIST_LIMIT = 500;

/** How far back to include when loading the agency calendar / overdue list. */
const DEFAULT_LOOKBACK_DAYS = 120;
/** How far ahead to include for upcoming / calendar months. */
const DEFAULT_LOOKAHEAD_DAYS = 180;

function isoDaysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

interface ActivityState {
  activities: Activity[];
  loading: boolean;
  error: string | null;
  /** Optional customer scope filter. */
  filterCustomerId: string | null;
  /** Optional status filter. */
  filterStatus: ActivityStatus | null;
  /** Optional type filter. */
  filterType: ActivityType | null;
  /** Optional scheduledAt lower bound (RFC3339). */
  filterFrom: string | null;
  /** Optional scheduledAt upper bound (RFC3339). */
  filterTo: string | null;
  search: string;

  fetchActivities: () => Promise<void>;
  createActivity: (data: CreateActivityInput) => Promise<Activity>;
  updateActivity: (id: string, data: UpdateActivityInput) => Promise<Activity>;
  deleteActivity: (id: string) => Promise<boolean>;
  setFilterCustomer: (customerId: string | null) => void;
  setFilterStatus: (status: ActivityStatus | null) => void;
  setFilterType: (type: ActivityType | null) => void;
  setFilterDateRange: (from: string | null, to: string | null) => void;
  setSearch: (search: string) => void;
}

export const useActivityStore = create<ActivityState>((set, get) => {
  const buildParams = (): QueryParams => {
    const {
      search,
      filterStatus,
      filterType,
      filterCustomerId,
      filterFrom,
      filterTo,
    } = get();
    const filters: Record<string, unknown> = {};
    if (filterStatus) filters.status = filterStatus;
    if (filterType) filters.type = filterType;
    if (filterCustomerId) filters.customerId = filterCustomerId;

    // Explicit range wins; otherwise apply a sensible window for the agency
    // list so overdue + multi-month calendar are covered without truncation.
    // Customer-scoped timeline skips the default window to preserve history.
    if (filterFrom) filters.from = filterFrom;
    else if (!filterCustomerId) filters.from = isoDaysFromNow(-DEFAULT_LOOKBACK_DAYS);
    if (filterTo) filters.to = filterTo;
    else if (!filterCustomerId) filters.to = isoDaysFromNow(DEFAULT_LOOKAHEAD_DAYS);

    return {
      page: 1,
      limit: ACTIVITY_LIST_LIMIT,
      search,
      sortBy: "scheduledAt",
      sortOrder: filterCustomerId ? "desc" : "asc",
      filters,
    };
  };

  const fetchActivities = async (): Promise<void> => {
    set({ loading: true, error: null });
    try {
      const { data } = await activityService.getActivities(buildParams());
      set({ activities: data, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load activities",
      });
    }
  };

  return {
    activities: [],
    loading: false,
    error: null,
    filterCustomerId: null,
    filterStatus: null,
    filterType: null,
    filterFrom: null,
    filterTo: null,
    search: "",

    fetchActivities,

    async createActivity(data) {
      set({ loading: true, error: null });
      try {
        const created = await activityService.createActivity(data);
        await fetchActivities();
        return created;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to create activity",
        });
        throw err;
      }
    },

    async updateActivity(id, data) {
      set({ loading: true, error: null });
      try {
        const updated = await activityService.updateActivity(id, data);
        await fetchActivities();
        return updated;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to update activity",
        });
        throw err;
      }
    },

    async deleteActivity(id) {
      set({ loading: true, error: null });
      try {
        const ok = await activityService.deleteActivity(id);
        await fetchActivities();
        return ok;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to delete activity",
        });
        throw err;
      }
    },

    setFilterCustomer(customerId) {
      set({ filterCustomerId: customerId });
      void fetchActivities();
    },

    setFilterStatus(status) {
      set({ filterStatus: status });
      void fetchActivities();
    },

    setFilterType(type) {
      set({ filterType: type });
      void fetchActivities();
    },

    setFilterDateRange(from, to) {
      set({ filterFrom: from, filterTo: to });
      void fetchActivities();
    },

    setSearch(search) {
      set({ search });
      void fetchActivities();
    },
  };
});
