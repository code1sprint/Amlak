/**
 * AMLAK CRM — Follow-up Service
 * -----------------------------
 * Simulated async data-access layer for scheduled Follow-ups, including
 * upcoming / completed timeline queries.
 */

import followupsData from "@/mock/followups.json";
import type {
  CreateFollowUpInput,
  FollowUp,
  PaginatedResponse,
  QueryParams,
  UpdateFollowUpInput,
} from "@/types";
import { applySort, runQuery, simulateDelay } from "./api-client";

const store: FollowUp[] = followupsData as unknown as FollowUp[];

/** Fetch a paginated list of follow-ups. */
export async function getFollowUps(
  params?: QueryParams,
): Promise<PaginatedResponse<FollowUp>> {
  await simulateDelay();
  return runQuery(store, params);
}

/** Get a single follow-up by id. */
export async function getFollowUpById(id: string): Promise<FollowUp | null> {
  await simulateDelay();
  return store.find((f) => f.id === id) ?? null;
}

/** Create a new follow-up. */
export async function createFollowUp(data: CreateFollowUpInput): Promise<FollowUp> {
  await simulateDelay();
  const record: FollowUp = {
    ...data,
    id: `f-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  store.push(record);
  return record;
}

/** Update an existing follow-up. */
export async function updateFollowUp(
  id: string,
  data: UpdateFollowUpInput,
): Promise<FollowUp> {
  await simulateDelay();
  const index = store.findIndex((f) => f.id === id);
  if (index === -1) throw new Error(`FollowUp "${id}" not found.`);
  const updated: FollowUp = { ...store[index], ...data };
  store[index] = updated;
  return updated;
}

/** Delete a follow-up. */
export async function deleteFollowUp(id: string): Promise<boolean> {
  await simulateDelay();
  const index = store.findIndex((f) => f.id === id);
  if (index === -1) return false;
  store.splice(index, 1);
  return true;
}

/** Fetch follow-ups scheduled at-or-after `from`, ascending by date. */
export async function getUpcomingFollowUps(
  from: Date = new Date(),
  limit = 10,
): Promise<FollowUp[]> {
  await simulateDelay();
  const fromMs = from.getTime();
  return applySort(
    store.filter((f) => new Date(f.scheduledAt).getTime() >= fromMs),
    "scheduledAt",
    "asc",
  ).slice(0, limit);
}

/** Fetch completed (CLOSED) follow-ups, newest first. */
export async function getCompletedFollowUps(limit = 10): Promise<FollowUp[]> {
  await simulateDelay();
  return applySort(
    store.filter((f) => f.status === ("CLOSED" as FollowUp["status"])),
    "scheduledAt",
    "desc",
  ).slice(0, limit);
}

/** Fetch all follow-ups for a customer. */
export async function getFollowUpsByCustomer(customerId: string): Promise<FollowUp[]> {
  await simulateDelay();
  return applySort(
    store.filter((f) => f.customerId === customerId),
    "scheduledAt",
    "desc",
  );
}
