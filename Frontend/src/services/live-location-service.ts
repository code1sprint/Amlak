/**
 * AMLAK CRM — Live Location API
 */

import {
  apiRequest,
  fetchAuthenticatedBlob,
  getApiBase,
} from "@/services/http-client";
import { buildLiveLocationWsUrl } from "@/lib/live-location";
import { getAccessToken } from "@/services/auth-token";

export type LiveLocationHistoryPreset =
  | "today"
  | "yesterday"
  | "week"
  | "custom";

export interface MyStatusResponse {
  enabled: boolean;
  status: string;
  lastSeen?: string | null;
  lat?: number | null;
  lng?: number | null;
  accuracy?: number | null;
  updateIntervalSec: number;
  staleAfterSec: number;
  offlineAfterSec: number;
  retentionMonths: number;
  wsPath: string;
}

export interface StaffLocationItem {
  userId: string;
  name: string;
  phone: string;
  role: string;
  roleLabel: string;
  avatar: string;
  enabled: boolean;
  status: string;
  lat?: number | null;
  lng?: number | null;
  accuracy?: number | null;
  lastSeen?: string | null;
  offlineSince?: string | null;
}

export interface StatusCounts {
  live: number;
  online: number;
  stale: number;
  offline: number;
  disabled: number;
  total: number;
}

export interface StaffListResponse {
  items: StaffLocationItem[];
  counts: StatusCounts;
}

export interface HistoryPoint {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: string;
}

export interface HistoryResponse {
  userId: string;
  from: string;
  to: string;
  points: HistoryPoint[];
  downsampled: boolean;
  retentionCutoff: string;
}

export interface RetentionAlert {
  userId: string;
  name: string;
  daysBefore: number;
  expireAt: string;
  oldestAt: string;
  message: string;
}

export interface LocationUpdatePayload {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: number;
}

export interface PresenceBroadcast {
  userId: string;
  lat: number;
  lng: number;
  accuracy: number;
  lastSeen: string;
  status: string;
  updatedAt?: string;
  enabled: boolean;
}

const BASE = "/api/v1/live-location";

export async function getMyStatus(): Promise<MyStatusResponse> {
  return apiRequest<MyStatusResponse>(`${BASE}/me`);
}

export async function setMyEnabled(
  enabled: boolean,
): Promise<MyStatusResponse> {
  return apiRequest<MyStatusResponse>(`${BASE}/me/enabled`, {
    method: "PUT",
    body: { enabled },
  });
}

export async function postMyUpdate(
  payload: LocationUpdatePayload,
): Promise<PresenceBroadcast> {
  return apiRequest<PresenceBroadcast>(`${BASE}/me/update`, {
    method: "POST",
    body: payload,
  });
}

export async function listStaff(params?: {
  q?: string;
  status?: string;
}): Promise<StaffListResponse> {
  return apiRequest<StaffListResponse>(`${BASE}/staff`, {
    query: {
      q: params?.q,
      status: params?.status,
    },
  });
}

export async function getStaffHistory(
  userId: string,
  params: {
    preset?: LiveLocationHistoryPreset;
    from?: string;
    to?: string;
  } = {},
): Promise<HistoryResponse> {
  return apiRequest<HistoryResponse>(`${BASE}/staff/${userId}/history`, {
    query: {
      preset: params.preset,
      from: params.from,
      to: params.to,
    },
  });
}

export async function listRetentionAlerts(): Promise<RetentionAlert[]> {
  return apiRequest<RetentionAlert[]>(`${BASE}/retention-alerts`);
}

/** Build WS URL using the current access token and optional server-provided path. */
export function getLiveLocationWsUrl(wsPath?: string): string | null {
  const token = getAccessToken();
  if (!token) return null;
  return buildLiveLocationWsUrl(
    token,
    wsPath || "/api/v1/live-location/ws",
    getApiBase(),
  );
}

export async function exportStaffHistory(
  userId: string,
  params: {
    format: "csv" | "excel";
    preset?: LiveLocationHistoryPreset;
    from?: string;
    to?: string;
  },
): Promise<void> {
  const qs = new URLSearchParams();
  qs.set("format", params.format);
  if (params.preset) qs.set("preset", params.preset);
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);

  const path = `${BASE}/staff/${encodeURIComponent(userId)}/export?${qs.toString()}`;
  const blob = await fetchAuthenticatedBlob(path);
  const ext = params.format === "excel" ? "xlsx" : "csv";
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = `live-location-${userId}.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
}
