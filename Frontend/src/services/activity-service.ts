/**
 * AMLAK CRM — Activity Service (real API)
 */

import type {
  Activity,
  CreateActivityInput,
  PaginatedResponse,
  QueryParams,
  UpdateActivityInput,
} from "@/types";
import { apiRequest } from "@/services/http-client";

export interface SAAvailabilityRequest {
  scheduledAt: string;
  durationMin?: number;
  excludeActivityId?: string;
  limit?: number;
}

export interface SAFreeSlot {
  start: string;
  end: string;
  label?: string;
}

export interface SABusyBlock {
  activityId: string;
  title: string;
  scheduledAt: string;
  endsAt: string;
  customerId?: string;
  consultantId?: string;
}

export interface SATimeSegment {
  start: string;
  end: string;
  kind: "free" | "busy" | string;
  activityId?: string;
  title?: string;
  customerId?: string;
  consultantId?: string;
}

export interface SADaySchedule {
  date: string;
  segments: SATimeSegment[];
}

export interface SAAvailabilityResponse {
  available: boolean;
  conflict: boolean;
  proposedStart: string;
  proposedEnd: string;
  durationMin: number;
  busy?: SABusyBlock[];
  freeSlots?: SAFreeSlot[];
  days?: SADaySchedule[];
  message?: string;
}

export async function getActivities(
  params?: QueryParams,
): Promise<PaginatedResponse<Activity>> {
  return apiRequest<PaginatedResponse<Activity>>("/api/v1/activities", {
    query: {
      page: params?.page,
      limit: params?.limit,
      search: params?.search,
      sortBy: params?.sortBy,
      sortOrder: params?.sortOrder,
      customerId: params?.filters?.customerId as string | undefined,
      leadId: params?.filters?.leadId as string | undefined,
      dealId: params?.filters?.dealId as string | undefined,
      consultantId: params?.filters?.consultantId as string | undefined,
      type: params?.filters?.type as string | undefined,
      status: params?.filters?.status as string | undefined,
      from: params?.filters?.from as string | undefined,
      to: params?.filters?.to as string | undefined,
    },
  });
}

export async function getActivityById(id: string): Promise<Activity | null> {
  try {
    return await apiRequest<Activity>(`/api/v1/activities/${id}`);
  } catch {
    return null;
  }
}

export async function createActivity(
  data: CreateActivityInput,
): Promise<Activity> {
  return apiRequest<Activity>("/api/v1/activities", {
    method: "POST",
    body: data,
  });
}

export async function updateActivity(
  id: string,
  data: UpdateActivityInput,
): Promise<Activity> {
  return apiRequest<Activity>(`/api/v1/activities/${id}`, {
    method: "PUT",
    body: data,
  });
}

export async function deleteActivity(id: string): Promise<boolean> {
  await apiRequest(`/api/v1/activities/${id}`, { method: "DELETE" });
  return true;
}

export async function getActivitiesByCustomer(
  customerId: string,
): Promise<Activity[]> {
  const res = await getActivities({
    page: 1,
    limit: 500,
    sortBy: "scheduledAt",
    sortOrder: "desc",
    filters: { customerId },
  });
  return res.data;
}

export async function getActivitiesByStatus(
  status: Activity["status"],
  customerId?: string,
): Promise<Activity[]> {
  const res = await getActivities({
    page: 1,
    limit: 500,
    sortBy: "scheduledAt",
    sortOrder: "asc",
    filters: {
      status,
      ...(customerId ? { customerId } : {}),
    },
  });
  return res.data;
}

export async function getActivitiesByType(
  type: Activity["type"],
  customerId?: string,
): Promise<Activity[]> {
  const res = await getActivities({
    page: 1,
    limit: 500,
    sortBy: "scheduledAt",
    sortOrder: "desc",
    filters: {
      type,
      ...(customerId ? { customerId } : {}),
    },
  });
  return res.data;
}

/** Check Super Admin calendar conflict and suggest free slots. */
export async function checkSAAvailability(
  data: SAAvailabilityRequest,
): Promise<SAAvailabilityResponse> {
  return apiRequest<SAAvailabilityResponse>(
    "/api/v1/activities/sa-availability",
    {
      method: "POST",
      body: data,
    },
  );
}

/** Default SA busy window used by the CRM when requireSuperAdmin is set. */
export const SA_MANDATORY_DURATION_MIN = 60;
