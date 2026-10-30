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

export interface AINextActivitySuggestion {
  shouldSchedule: boolean;
  type: string;
  title: string;
  suggestedDays: number;
  suggestedHour?: number;
  reason?: string;
}

export interface AIAnalyzeNoteRequest {
  activityType: string;
  rawNote: string;
  currentLeadStage?: string;
  customerName?: string;
}

export interface AIAnalyzeNoteResponse {
  outcome: string;
  outcomeNote: string;
  suggestedLeadStage?: string | null;
  stageReason?: string | null;
  nextActivity?: AINextActivitySuggestion | null;
  model: string;
  engine: string;
}

export async function analyzeActivityNote(
  data: AIAnalyzeNoteRequest,
): Promise<AIAnalyzeNoteResponse> {
  return apiRequest<AIAnalyzeNoteResponse>("/api/v1/activities/ai-analyze", {
    method: "POST",
    body: data,
  });
}

export type AIPriorityLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface AIPrioritizedActivityItem {
  activityId: string;
  priority: AIPriorityLevel;
  score: number;
  reason: string;
  suggestedAction: string;
  suggestedTimeSlot: string;
  suggestedScheduledAt?: string | null;
}

export interface AIDailyTimelineBlock {
  timeSlot: string;
  title: string;
  activityIds: string[];
  focusDescription: string;
}

export interface AIWorkbenchPrioritizeResponse {
  summary: string;
  prioritizedActivities: AIPrioritizedActivityItem[];
  dailyTimeline: AIDailyTimelineBlock[];
  model: string;
  engine: string;
}

export async function prioritizeWorkbenchActivities(
  consultantId?: string,
): Promise<AIWorkbenchPrioritizeResponse> {
  return apiRequest<AIWorkbenchPrioritizeResponse>(
    "/api/v1/activities/ai-prioritize",
    {
      query: consultantId ? { consultantId } : undefined,
    },
  );
}

export interface AIBriefingPropertyItem {
  propertyId: string;
  code: string;
  title: string;
  dealType: string;
  price: number;
  mortgage: number;
  rent: number;
  district: string;
  city: string;
  rooms: number;
  area: number;
  score: number;
  reasons: string[];
}

export interface AICommunicationDrafts {
  visitReminder: string;
  postMeetingFollowup: string;
  newOptionsPitch: string;
}

export interface AIPreCallBriefingResponse {
  threeLineSummary: string[];
  keyTalkingPoints: string[];
  matchedProperties: AIBriefingPropertyItem[];
  communicationDrafts: AICommunicationDrafts;
  model: string;
  engine: string;
}

export async function getPreCallBriefing(
  activityId: string,
): Promise<AIPreCallBriefingResponse> {
  return apiRequest<AIPreCallBriefingResponse>(
    `/api/v1/activities/${activityId}/pre-call-briefing`,
  );
}



