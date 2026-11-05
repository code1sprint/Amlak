/**
 * AMLAK CRM — Support / Ticket Service
 * ------------------------------------
 * Connects directly to the KaraPardaz Ticketing proxy routes.
 */

import type { PaginatedResponse, QueryParams, SupportTicket } from "@/types";

interface GetTicketsParams extends QueryParams {
  userId?: string;
}

/** Fetch a paginated list of support tickets for the current consultant. */
export async function getTickets(
  params?: GetTicketsParams,
): Promise<PaginatedResponse<SupportTicket>> {
  const query = new URLSearchParams();
  if (params?.userId) query.set("userId", params.userId);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));

  const res = await fetch(`/api/tickets?${query.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    throw new Error("خطا در دریافت لیست تیکت‌ها از کاراپردازآوند.");
  }

  const data = await res.json();
  const tickets: SupportTicket[] = (data.tickets || []).map((t: SupportTicket) => ({
    ...t,
    id: t._id || t.id || t.ticketNumber || "",
  }));

  const page = data.pagination?.page || 1;
  const totalPages = data.pagination?.totalPages || 1;

  return {
    data: tickets,
    pagination: {
      total: data.pagination?.total || tickets.length,
      page,
      limit: data.pagination?.limit || 20,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

/** Get a single ticket by id with full message history. */
export async function getTicketById(
  id: string,
  userId: string,
): Promise<SupportTicket | null> {
  const res = await fetch(`/api/tickets/${id}?userId=${encodeURIComponent(userId)}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error("خطا در دریافت جزئیات تیکت.");
  }

  const data = await res.json();
  if (!data.ticket) return null;

  return {
    ...data.ticket,
    id: data.ticket._id || data.ticket.id || data.ticket.ticketNumber,
  };
}

export interface CreateTicketPayload {
  requester: {
    userId: string;
    name: string;
    phone?: string;
    email?: string;
    organization?: string;
  };
  department: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  subject: string;
  message: string;
}

/** Create a new support ticket in KaraPardaz. */
export async function createTicket(
  data: CreateTicketPayload,
): Promise<SupportTicket> {
  const res = await fetch("/api/tickets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  const resData = await res.json();
  if (!res.ok) {
    throw new Error(resData.message || "خطا در ثبت تیکت جدید.");
  }

  return {
    ...resData.ticket,
    id: resData.ticket._id || resData.ticket.id || resData.ticket.ticketNumber,
  };
}

/** Append a consultant reply to an existing ticket. */
export async function addTicketMessage(
  ticketId: string,
  payload: { userId: string; userName?: string; message: string },
): Promise<SupportTicket> {
  const res = await fetch(`/api/tickets/${ticketId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const resData = await res.json();
  if (!res.ok) {
    throw new Error(resData.message || "خطا در ارسال پاسخ تیکت.");
  }

  return {
    ...resData.ticket,
    id: resData.ticket._id || resData.ticket.id || resData.ticket.ticketNumber,
  };
}

/** Close a ticket. */
export async function closeTicket(
  ticketId: string,
  userId: string,
): Promise<SupportTicket> {
  const res = await fetch(`/api/tickets/${ticketId}/close`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId }),
  });

  const resData = await res.json();
  if (!res.ok) {
    throw new Error(resData.message || "خطا در بستن تیکت.");
  }

  return {
    ...resData.ticket,
    id: resData.ticket._id || resData.ticket.id || resData.ticket.ticketNumber,
  };
}
