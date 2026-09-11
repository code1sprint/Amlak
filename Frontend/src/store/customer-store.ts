/**
 * AMLAK CRM — Customer Store (Zustand)
 * ------------------------------------
 * Central UI state for the Customers domain. The store is the ONLY place
 * that talks to the customer service layer; components subscribe to this
 * store for data and call its actions to trigger mutations.
 */

import { create } from "zustand";

import type {
  Customer,
  CreateCustomerInput,
  PaginationMeta,
  QueryParams,
  UpdateCustomerInput,
} from "@/types";
import * as customerService from "@/services/customer-service";

/** Filters specific to the customer list view. */
export interface CustomerFilters {
  /** Matches if the customer `roles` array contains this value. */
  roles?: Customer["roles"][number];
  assignedConsultantId?: string;
  isActive?: boolean;
}

/** Shape of the customer store. */
interface CustomerState {
  /** The currently-loaded page of customers. */
  customers: Customer[];
  /** Loading flag for list operations. */
  loading: boolean;
  /** Error message from the last failed operation (null when none). */
  error: string | null;
  /** Pagination metadata returned by the service. */
  pagination: PaginationMeta;
  /** Free-text search term. */
  search: string;
  /** Structured filters. */
  filters: CustomerFilters;
  /** Current page. */
  page: number;
  /** Items per page. */
  limit: number;
  /** Active sort field. */
  sortBy: string;
  /** Active sort order. */
  sortOrder: "asc" | "desc";

  /** Fetch the customer list using the current search/filter/page state. */
  fetchCustomers: () => Promise<void>;
  /** Create a new customer then refresh the list. */
  createCustomer: (data: CreateCustomerInput) => Promise<Customer>;
  /** Update an existing customer then refresh the list. */
  updateCustomer: (id: string, data: UpdateCustomerInput) => Promise<Customer>;
  /** Delete a customer then refresh the list. */
  deleteCustomer: (id: string) => Promise<boolean>;
  /** Replace the structured filters and reload. */
  setFilters: (filters: CustomerFilters) => void;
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

export const useCustomerStore = create<CustomerState>((set, get) => {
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
  const fetchCustomers = async (): Promise<void> => {
    set({ loading: true, error: null });
    try {
      const { data, pagination } = await customerService.getCustomers(buildParams());
      set({ customers: data, pagination, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load customers",
      });
    }
  };

  return {
    customers: [],
    loading: false,
    error: null,
    pagination: initialPagination,
    search: "",
    filters: {},
    page: 1,
    limit: 10,
    sortBy: "createdAt",
    sortOrder: "desc",

    fetchCustomers,

    async createCustomer(data) {
      set({ loading: true, error: null });
      try {
        const created = await customerService.createCustomer(data);
        await fetchCustomers();
        return created;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to create customer",
        });
        throw err;
      }
    },

    async updateCustomer(id, data) {
      set({ loading: true, error: null });
      try {
        const updated = await customerService.updateCustomer(id, data);
        await fetchCustomers();
        return updated;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to update customer",
        });
        throw err;
      }
    },

    async deleteCustomer(id) {
      set({ loading: true, error: null });
      try {
        const ok = await customerService.deleteCustomer(id);
        await fetchCustomers();
        return ok;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to delete customer",
        });
        throw err;
      }
    },

    setFilters(filters) {
      set({ filters, page: 1 });
      void fetchCustomers();
    },

    setSearch(search) {
      set({ search, page: 1 });
      void fetchCustomers();
    },

    setPage(page) {
      set({ page });
      void fetchCustomers();
    },

    setLimit(limit) {
      set({ limit, page: 1 });
      void fetchCustomers();
    },

    setSort(sortBy, sortOrder) {
      set({ sortBy, sortOrder });
      void fetchCustomers();
    },
  };
});
