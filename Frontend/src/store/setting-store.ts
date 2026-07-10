/**
 * AMLAK CRM — Setting Store (Zustand)
 * ------------------------------------
 * Central UI state for the application/system settings domain. The store is
 * the ONLY place that talks to the setting service layer; components subscribe
 * to this store for data and call its actions to trigger mutations.
 */

import { create } from "zustand";

import type {
  CreateSettingInput,
  PaginationMeta,
  QueryParams,
  Setting,
  SettingCategory,
  UpdateSettingInput,
} from "@/types";
import * as settingService from "@/services/setting-service";

/** Structured filters for the settings list view. */
export interface SettingFilters {
  category?: SettingCategory;
  isActive?: boolean;
}

/** Shape of the settings store. */
interface SettingState {
  /** The currently-loaded page of settings. */
  settings: Setting[];
  /** Loading flag for list operations. */
  loading: boolean;
  /** Error message from the last failed operation (null when none). */
  error: string | null;
  /** Pagination metadata returned by the service. */
  pagination: PaginationMeta;
  /** Free-text search term. */
  search: string;
  /** Structured filters. */
  filters: SettingFilters;
  /** Current page. */
  page: number;
  /** Items per page. */
  limit: number;
  /** Active sort field. */
  sortBy: string;
  /** Active sort order. */
  sortOrder: "asc" | "desc";

  /** Fetch the settings list using the current search/filter/page state. */
  fetchSettings: () => Promise<void>;
  /** Create a new setting then refresh the list. */
  createSetting: (data: CreateSettingInput) => Promise<Setting>;
  /** Update an existing setting then refresh the list. */
  updateSetting: (id: string, data: UpdateSettingInput) => Promise<Setting>;
  /** Delete a setting then refresh the list. */
  deleteSetting: (id: string) => Promise<boolean>;
  /** Replace the structured filters and reload. */
  setFilters: (filters: SettingFilters) => void;
  /** Set the search term and reload from page 1. */
  setSearch: (search: string) => void;
  /** Set the page and reload. */
  setPage: (page: number) => void;
  /** Set the page size and reload from page 1. */
  setLimit: (limit: number) => void;
  /** Set the sort field/order and reload. */
  setSort: (sortBy: string, sortOrder: "asc" | "desc") => void;
}

const initialPagination: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

export const useSettingStore = create<SettingState>((set, get) => {
  /** Build QueryParams from the current store state. */
  const buildParams = (): QueryParams => {
    const { page, limit, search, sortBy, sortOrder, filters } = get();
    return {
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      filters: filters as unknown as Record<string, unknown>,
    };
  };

  /** Run a fetch and patch state with results or an error. */
  const fetchSettings = async (): Promise<void> => {
    set({ loading: true, error: null });
    try {
      const { data, pagination } = await settingService.getSettings(
        buildParams(),
      );
      set({ settings: data, pagination, loading: false });
    } catch (err) {
      set({
        loading: false,
        error:
          err instanceof Error ? err.message : "Failed to load settings",
      });
    }
  };

  return {
    settings: [],
    loading: false,
    error: null,
    pagination: initialPagination,
    search: "",
    filters: {},
    page: 1,
    limit: 10,
    sortBy: "createdAt",
    sortOrder: "desc",

    fetchSettings,

    async createSetting(data) {
      set({ loading: true, error: null });
      try {
        const created = await settingService.createSetting(data);
        await fetchSettings();
        return created;
      } catch (err) {
        set({
          loading: false,
          error:
            err instanceof Error ? err.message : "Failed to create setting",
        });
        throw err;
      }
    },

    async updateSetting(id, data) {
      set({ loading: true, error: null });
      try {
        const updated = await settingService.updateSetting(id, data);
        await fetchSettings();
        return updated;
      } catch (err) {
        set({
          loading: false,
          error:
            err instanceof Error ? err.message : "Failed to update setting",
        });
        throw err;
      }
    },

    async deleteSetting(id) {
      set({ loading: true, error: null });
      try {
        const ok = await settingService.deleteSetting(id);
        await fetchSettings();
        return ok;
      } catch (err) {
        set({
          loading: false,
          error:
            err instanceof Error ? err.message : "Failed to delete setting",
        });
        throw err;
      }
    },

    setFilters(filters) {
      set({ filters, page: 1 });
      void fetchSettings();
    },

    setSearch(search) {
      set({ search, page: 1 });
      void fetchSettings();
    },

    setPage(page) {
      set({ page });
      void fetchSettings();
    },

    setLimit(limit) {
      set({ limit, page: 1 });
      void fetchSettings();
    },

    setSort(sortBy, sortOrder) {
      set({ sortBy, sortOrder });
      void fetchSettings();
    },
  };
});
