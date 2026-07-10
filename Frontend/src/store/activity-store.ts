/**
 * AMLAK CRM — Activity Store (Zustand)
 * ------------------------------------
 * UI state for the Activities timeline, supporting filtering by customer,
 * status, and type.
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
  search: string;

  fetchActivities: () => Promise<void>;
  createActivity: (data: CreateActivityInput) => Promise<Activity>;
  updateActivity: (id: string, data: UpdateActivityInput) => Promise<Activity>;
  deleteActivity: (id: string) => Promise<boolean>;
  setFilterCustomer: (customerId: string | null) => void;
  setFilterStatus: (status: ActivityStatus | null) => void;
  setFilterType: (type: ActivityType | null) => void;
  setSearch: (search: string) => void;
}

export const useActivityStore = create<ActivityState>((set, get) => {
  const buildParams = (): QueryParams => {
    const { search, filterStatus, filterType, filterCustomerId } = get();
    const filters: Record<string, unknown> = {};
    if (filterStatus) filters.status = filterStatus;
    if (filterType) filters.type = filterType;
    if (filterCustomerId) filters.customerId = filterCustomerId;
    return {
      page: 1,
      limit: 100,
      search,
      sortBy: "scheduledAt",
      sortOrder: "desc",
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

    setSearch(search) {
      set({ search });
      void fetchActivities();
    },
  };
});
