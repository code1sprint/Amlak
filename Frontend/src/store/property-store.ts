/**
 * AMLAK CRM — Property Store (Zustand)
 * ------------------------------------
 * UI state for the Properties domain, including card/table view toggle
 * and structured search filters.
 */

import { create } from "zustand";

import type {
  CreatePropertyInput,
  PaginationMeta,
  Property,
  QueryParams,
  UpdatePropertyInput,
} from "@/types";
import type { PropertySearchFilters } from "@/services/property-service";
import * as propertyService from "@/services/property-service";

/** Display mode for the property grid. */
export type PropertyViewMode = "card" | "table";

interface PropertyState {
  properties: Property[];
  loading: boolean;
  error: string | null;
  pagination: PaginationMeta;
  search: string;
  advancedFilters: PropertySearchFilters;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
  viewMode: PropertyViewMode;

  fetchProperties: () => Promise<void>;
  createProperty: (data: CreatePropertyInput) => Promise<Property>;
  updateProperty: (id: string, data: UpdatePropertyInput) => Promise<Property>;
  deleteProperty: (id: string) => Promise<boolean>;
  searchProperties: (filters: PropertySearchFilters) => Promise<void>;
  setSearch: (search: string) => void;
  setAdvancedFilters: (filters: PropertySearchFilters) => void;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  setSort: (sortBy: string, sortOrder: "asc" | "desc") => void;
  setViewMode: (mode: PropertyViewMode) => void;
  setPropertyPublishToSite: (id: string, publishToSite: boolean) => void;
}

const initialPagination: PaginationMeta = {
  page: 1,
  limit: 12,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

export const usePropertyStore = create<PropertyState>((set, get) => {
  const buildParams = (): QueryParams => {
    const { page, limit, search, sortBy, sortOrder } = get();
    return { page, limit, search, sortBy, sortOrder };
  };

  const fetchProperties = async (): Promise<void> => {
    const { advancedFilters } = get();
    set({ loading: true, error: null });
    try {
      // Always go through searchProperties so text search and advanced filters
      // combine on the same API request.
      const result = await propertyService.searchProperties(
        advancedFilters,
        buildParams(),
      );
      set({ properties: result.data, pagination: result.pagination, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load properties",
      });
    }
  };

  return {
    properties: [],
    loading: false,
    error: null,
    pagination: initialPagination,
    search: "",
    advancedFilters: {},
    page: 1,
    limit: 12,
    sortBy: "createdAt",
    sortOrder: "desc",
    viewMode: "card",

    fetchProperties,

    async createProperty(data) {
      set({ loading: true, error: null });
      try {
        const created = await propertyService.createProperty(data);
        try {
          await fetchProperties();
        } catch {
          set({ loading: false });
        }
        return created;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to create property",
        });
        throw err;
      }
    },

    async updateProperty(id, data) {
      set({ loading: true, error: null });
      try {
        const updated = await propertyService.updateProperty(id, data);
        await fetchProperties();
        return updated;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to update property",
        });
        throw err;
      }
    },

    async deleteProperty(id) {
      set({ loading: true, error: null });
      try {
        const ok = await propertyService.deleteProperty(id);
        await fetchProperties();
        return ok;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to delete property",
        });
        throw err;
      }
    },

    async searchProperties(filters) {
      set({ advancedFilters: filters, page: 1 });
      await fetchProperties();
    },

    setSearch(search) {
      set({ search, page: 1 });
      void fetchProperties();
    },

    setAdvancedFilters(filters) {
      set({ advancedFilters: filters, page: 1 });
      void fetchProperties();
    },

    setPage(page) {
      set({ page });
      void fetchProperties();
    },

    setLimit(limit) {
      set({ limit, page: 1 });
      void fetchProperties();
    },

    setSort(sortBy, sortOrder) {
      set({ sortBy, sortOrder });
      void fetchProperties();
    },

    setViewMode(mode) {
      set({ viewMode: mode });
    },

    setPropertyPublishToSite(id, publishToSite) {
      set((state) => ({
        properties: state.properties.map((p) =>
          p.id === id ? { ...p, publishToSite } : p,
        ),
      }));
    },
  };
});
