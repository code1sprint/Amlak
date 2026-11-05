/**
 * AMLAK CRM — Support Store (Zustand)
 * -----------------------------------
 * Holds support tickets plus communication actions with KaraPardaz.
 */

import { create } from "zustand";
import type { SupportTicket } from "@/types";
import * as ticketService from "@/services/ticket-service";

interface SupportState {
  tickets: SupportTicket[];
  activeTicket: SupportTicket | null;
  loading: boolean;
  error: string | null;
  search: string;

  fetchTickets: (userId?: string) => Promise<void>;
  setActiveTicket: (ticket: SupportTicket | null) => void;
  setSearch: (search: string) => void;
  createTicket: (data: ticketService.CreateTicketPayload) => Promise<SupportTicket>;
  addReply: (ticketId: string, payload: { userId: string; userName?: string; message: string }) => Promise<void>;
  closeTicket: (ticketId: string, userId: string) => Promise<void>;
}

export const useSupportStore = create<SupportState>((set, get) => ({
  tickets: [],
  activeTicket: null,
  loading: false,
  error: null,
  search: "",

  async fetchTickets(userId?: string) {
    set({ loading: true, error: null });
    try {
      const res = await ticketService.getTickets({ userId, limit: 50 });
      set({ tickets: res.data, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "خطا در دریافت لیست تیکت‌ها",
      });
    }
  },

  setActiveTicket(ticket) {
    set({ activeTicket: ticket });
  },

  setSearch(search) {
    set({ search });
  },

  async createTicket(data) {
    const record = await ticketService.createTicket(data);
    set({ tickets: [record, ...get().tickets] });
    return record;
  },

  async addReply(ticketId, payload) {
    const updated = await ticketService.addTicketMessage(ticketId, payload);
    set({
      activeTicket: updated,
      tickets: get().tickets.map((t) => (t.id === ticketId || t._id === ticketId ? updated : t)),
    });
  },

  async closeTicket(ticketId, userId) {
    const updated = await ticketService.closeTicket(ticketId, userId);
    set({
      activeTicket: updated,
      tickets: get().tickets.map((t) => (t.id === ticketId || t._id === ticketId ? updated : t)),
    });
  },
}));
