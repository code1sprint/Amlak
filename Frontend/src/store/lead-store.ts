/**
 * AMLAK CRM — Lead Store (Zustand)
 * --------------------------------
 * UI state for the Leads / funnel domain.
 */

import { create } from "zustand";

import type {
  CreateLeadInput,
  Lead,
  LeadIntent,
  LeadStage,
  PaginationMeta,
  QueryParams,
  UpdateLeadInput,
} from "@/types";
import * as leadService from "@/services/lead-service";

export interface LeadFilters {
  intent?: LeadIntent;
  stage?: LeadStage;
  assignedConsultantId?: string;
  customerId?: string;
}

interface LeadState {
  leads: Lead[];
  loading: boolean;
  error: string | null;
  pagination: PaginationMeta;
  search: string;
  filters: LeadFilters;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: "asc" | "desc";

  fetchLeads: () => Promise<void>;
  createLead: (data: CreateLeadInput) => Promise<Lead>;
  updateLead: (id: string, data: UpdateLeadInput) => Promise<Lead>;
  deleteLead: (id: string) => Promise<boolean>;
  setFilters: (filters: LeadFilters) => void;
  setSearch: (search: string) => void;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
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

export const useLeadStore = create<LeadState>((set, get) => {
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

  const fetchLeads = async (): Promise<void> => {
    set({ loading: true, error: null });
    try {
      const { data, pagination } = await leadService.getLeads(buildParams());
      set({ leads: data, pagination, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load leads",
      });
    }
  };

  return {
    leads: [],
    loading: false,
    error: null,
    pagination: initialPagination,
    search: "",
    filters: {},
    page: 1,
    limit: 20,
    sortBy: "updatedAt",
    sortOrder: "desc",

    fetchLeads,

    async createLead(data) {
      set({ loading: true, error: null });
      try {
        const created = await leadService.createLead(data);
        await fetchLeads();
        return created;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to create lead",
        });
        throw err;
      }
    },

    async updateLead(id, data) {
      set({ loading: true, error: null });
      try {
        const updated = await leadService.updateLead(id, data);
        await fetchLeads();
        return updated;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to update lead",
        });
        throw err;
      }
    },

    async deleteLead(id) {
      set({ loading: true, error: null });
      try {
        const ok = await leadService.deleteLead(id);
        await fetchLeads();
        return ok;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to delete lead",
        });
        throw err;
      }
    },

    setFilters(filters) {
      set({ filters, page: 1 });
      void fetchLeads();
    },

    setSearch(search) {
      set({ search, page: 1 });
      void fetchLeads();
    },

    setPage(page) {
      set({ page });
      void fetchLeads();
    },

    setLimit(limit) {
      set({ limit, page: 1 });
      void fetchLeads();
    },

    setSort(sortBy, sortOrder) {
      set({ sortBy, sortOrder });
      void fetchLeads();
    },
  };
});
