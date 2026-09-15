/**
 * AMLAK CRM — Deal Store (Zustand)
 */

import { create } from "zustand";

import type {
  CreateDealInput,
  Deal,
  DealListItem,
  DealStatus,
  DealType,
  PaginationMeta,
  QueryParams,
  TransitionDealInput,
  UpdateDealInput,
} from "@/types";
import * as dealService from "@/services/deal-service";

export interface DealFilters {
  type?: DealType;
  status?: DealStatus;
  primaryConsultantId?: string;
  propertyId?: string;
  leadId?: string;
  customerId?: string;
}

interface DealState {
  deals: DealListItem[];
  loading: boolean;
  error: string | null;
  pagination: PaginationMeta;
  search: string;
  filters: DealFilters;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: "asc" | "desc";

  fetchDeals: () => Promise<void>;
  createDeal: (data: CreateDealInput) => Promise<Deal>;
  updateDeal: (id: string, data: UpdateDealInput) => Promise<Deal>;
  transitionDeal: (id: string, data: TransitionDealInput) => Promise<Deal>;
  deleteDeal: (id: string) => Promise<boolean>;
  setFilters: (filters: DealFilters) => void;
  setSearch: (search: string) => void;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
}

const initialPagination: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

export const useDealStore = create<DealState>((set, get) => {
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

  const fetchDeals = async (): Promise<void> => {
    set({ loading: true, error: null });
    try {
      const { data, pagination } = await dealService.getDeals(buildParams());
      set({ deals: data, pagination, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load deals",
      });
    }
  };

  return {
    deals: [],
    loading: false,
    error: null,
    pagination: initialPagination,
    search: "",
    filters: {},
    page: 1,
    limit: 20,
    sortBy: "updatedAt",
    sortOrder: "desc",

    fetchDeals,

    async createDeal(data) {
      set({ loading: true, error: null });
      try {
        const created = await dealService.createDeal(data);
        await fetchDeals();
        return created;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to create deal",
        });
        throw err;
      }
    },

    async updateDeal(id, data) {
      set({ loading: true, error: null });
      try {
        const updated = await dealService.updateDeal(id, data);
        await fetchDeals();
        return updated;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to update deal",
        });
        throw err;
      }
    },

    async transitionDeal(id, data) {
      set({ loading: true, error: null });
      try {
        const updated = await dealService.transitionDeal(id, data);
        await fetchDeals();
        return updated;
      } catch (err) {
        set({
          loading: false,
          error:
            err instanceof Error ? err.message : "Failed to transition deal",
        });
        throw err;
      }
    },

    async deleteDeal(id) {
      set({ loading: true, error: null });
      try {
        const ok = await dealService.deleteDeal(id);
        await fetchDeals();
        return ok;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to delete deal",
        });
        throw err;
      }
    },

    setFilters(filters) {
      set({ filters, page: 1 });
      void fetchDeals();
    },

    setSearch(search) {
      set({ search, page: 1 });
      void fetchDeals();
    },

    setPage(page) {
      set({ page });
      void fetchDeals();
    },

    setLimit(limit) {
      set({ limit, page: 1 });
      void fetchDeals();
    },
  };
});
