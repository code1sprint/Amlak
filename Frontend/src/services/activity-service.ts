/**
 * AMLAK CRM — Activity Service
 * ----------------------------
 * Simulated async data-access layer for customer Activities (timeline /
 * follow-up events).
 */

import activitiesData from "@/mock/activities.json";
import type {
  Activity,
  ActivityStatus,
  ActivityType,
  CreateActivityInput,
  PaginatedResponse,
  QueryParams,
  UpdateActivityInput,
} from "@/types";
import { applySort, runQuery, simulateDelay } from "./api-client";

const store: Activity[] = activitiesData as unknown as Activity[];

/** Fetch a paginated list of activities. */
export async function getActivities(
  params?: QueryParams,
): Promise<PaginatedResponse<Activity>> {
  await simulateDelay();
  return runQuery(store, params);
}

/** Get a single activity by id. */
export async function getActivityById(id: string): Promise<Activity | null> {
  await simulateDelay();
  return store.find((a) => a.id === id) ?? null;
}

/** Create a new activity. */
export async function createActivity(data: CreateActivityInput): Promise<Activity> {
  await simulateDelay();
  const record: Activity = { ...data, id: `a-${Date.now()}`, createdAt: new Date().toISOString() };
  store.push(record);
  return record;
}

/** Update an existing activity. */
export async function updateActivity(
  id: string,
  data: UpdateActivityInput,
): Promise<Activity> {
  await simulateDelay();
  const index = store.findIndex((a) => a.id === id);
  if (index === -1) throw new Error(`Activity "${id}" not found.`);
  const updated: Activity = { ...store[index], ...data };
  store[index] = updated;
  return updated;
}

/** Delete an activity. */
export async function deleteActivity(id: string): Promise<boolean> {
  await simulateDelay();
  const index = store.findIndex((a) => a.id === id);
  if (index === -1) return false;
  store.splice(index, 1);
  return true;
}

/** Fetch all activities belonging to a given customer (newest first). */
export async function getActivitiesByCustomer(customerId: string): Promise<Activity[]> {
  await simulateDelay();
  return applySort(
    store.filter((a) => a.customerId === customerId),
    "scheduledAt",
    "desc",
  );
}

/** Fetch activities filtered by status, optionally constrained to a customer. */
export async function getActivitiesByStatus(
  status: ActivityStatus,
  customerId?: string,
): Promise<Activity[]> {
  await simulateDelay();
  return applySort(
    store.filter(
      (a) => a.status === status && (customerId ? a.customerId === customerId : true),
    ),
    "scheduledAt",
    "asc",
  );
}

/** Fetch activities filtered by type, optionally constrained to a customer. */
export async function getActivitiesByType(
  type: ActivityType,
  customerId?: string,
): Promise<Activity[]> {
  await simulateDelay();
  return applySort(
    store.filter(
      (a) => a.type === type && (customerId ? a.customerId === customerId : true),
    ),
    "scheduledAt",
    "desc",
  );
}
