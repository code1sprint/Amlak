/**
 * AMLAK CRM — Support Store (Zustand)
 * -----------------------------------
 * Holds support tickets plus CRUD actions.
 */

import { create } from "zustand";

import type { CreateTicketInput, SupportTicket } from "@/types";
import * as ticketService from "@/services/ticket-service";

interface SupportState {
  tickets: SupportTicket[];
  loading: boolean;
  error: string | null;
  search: string;

  fetchTickets: () => Promise<void>;
  setSearch: (search: string) => void;
  createTicket: (data: CreateTicketInput) => Promise<SupportTicket>;
  updateStatus: (id: string, status: SupportTicket["status"]) => Promise<void>;
  deleteTicket: (id: string) => Promise<boolean>;
}

export const useSupportStore = create<SupportState>((set, get) => ({
  tickets: [],
  loading: false,
  error: null,
  search: "",

  async fetchTickets() {
    set({ loading: true, error: null });
    try {
      const res = await ticketService.getTickets({ limit: 9999 });
      set({ tickets: res.data, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load tickets",
      });
    }
  },

  setSearch(search) {
    set({ search });
  },

  async createTicket(data) {
    const record = await ticketService.createTicket(data);
    set({ tickets: [record, ...get().tickets] });
    return record;
  },

  async updateStatus(id, status) {
    const updated = await ticketService.updateTicket(id, { status });
    set({
      tickets: get().tickets.map((t) => (t.id === id ? updated : t)),
    });
  },

  async deleteTicket(id) {
    const ok = await ticketService.deleteTicket(id);
    if (ok) set({ tickets: get().tickets.filter((t) => t.id !== id) });
    return ok;
  },
}));
