/**
 * AMLAK CRM — Support / Ticket Service
 * ------------------------------------
 * Simulated async data-access layer for support tickets.
 */

import ticketsData from "@/mock/tickets.json";
import type {
  CreateTicketInput,
  PaginatedResponse,
  QueryParams,
  SupportTicket,
  UpdateTicketInput,
} from "@/types";
import { TicketStatus } from "@/types";
import { runQuery, simulateDelay } from "./api-client";

const store: SupportTicket[] = ticketsData as unknown as SupportTicket[];

/** Fetch a paginated list of support tickets. */
export async function getTickets(
  params?: QueryParams,
): Promise<PaginatedResponse<SupportTicket>> {
  await simulateDelay();
  return runQuery(store, params);
}

/** Get a single ticket by id. */
export async function getTicketById(id: string): Promise<SupportTicket | null> {
  await simulateDelay();
  return store.find((t) => t.id === id) ?? null;
}

/** Create a new support ticket (defaults to OPEN status). */
export async function createTicket(
  data: CreateTicketInput,
): Promise<SupportTicket> {
  await simulateDelay();
  const ts = new Date().toISOString();
  const record: SupportTicket = {
    ...data,
    id: `tk-${Date.now()}`,
    status: TicketStatus.OPEN,
    createdAt: ts,
    updatedAt: ts,
  };
  store.push(record);
  return record;
}

/** Update a ticket (e.g. change status/priority). */
export async function updateTicket(
  id: string,
  data: UpdateTicketInput,
): Promise<SupportTicket> {
  await simulateDelay();
  const index = store.findIndex((t) => t.id === id);
  if (index === -1) throw new Error(`Ticket "${id}" not found.`);
  const updated: SupportTicket = {
    ...store[index],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  store[index] = updated;
  return updated;
}

/** Delete a ticket. */
export async function deleteTicket(id: string): Promise<boolean> {
  await simulateDelay();
  const index = store.findIndex((t) => t.id === id);
  if (index === -1) return false;
  store.splice(index, 1);
  return true;
}
