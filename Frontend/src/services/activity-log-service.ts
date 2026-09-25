/**
 * AMLAK CRM — Activity Log (audit trail) API client.
 */

import { apiRequest } from "@/services/http-client";

export type ActivityFieldChange = {
  field: string;
  oldValue?: unknown;
  newValue?: unknown;
};

export type ActivityLogItem = {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  userAvatar?: string;
  action: string;
  module: string;
  entityType: string;
  entityId: string;
  route: string;
  method: string;
  description: string;
  timestamp: string;
  changes?: ActivityFieldChange[];
  metadata?: Record<string, unknown>;
};

export type ActivityLogListResponse = {
  data: ActivityLogItem[];
  total: number;
  page: number;
  limit: number;
};

export type ActivityLogRetentionStats = {
  total: number;
  oldestTimestamp?: string;
  estimatedDeletionAt?: string;
  daysUntilDeletion?: number;
  approachingExpiration: number;
  showWarning: boolean;
  retentionDays: number;
  warningDays: number;
};

export type ActivityLogMetaResponse = {
  stats: ActivityLogRetentionStats;
  actions: string[];
  modules: string[];
};

export type ActivityLogListParams = {
  userId?: string;
  userRole?: string;
  module?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  route?: string;
  search?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
};

export async function getActivityLogMeta(): Promise<ActivityLogMetaResponse> {
  return apiRequest<ActivityLogMetaResponse>("/api/v1/reports/activity-logs/meta");
}

export async function listActivityLogs(
  params?: ActivityLogListParams,
): Promise<ActivityLogListResponse> {
  return apiRequest<ActivityLogListResponse>("/api/v1/reports/activity-logs", {
    query: {
      userId: params?.userId,
      userRole: params?.userRole,
      module: params?.module,
      action: params?.action,
      entityType: params?.entityType,
      entityId: params?.entityId,
      route: params?.route,
      search: params?.search,
      from: params?.from,
      to: params?.to,
      page: params?.page,
      limit: params?.limit,
    },
  });
}

export async function getActivityLog(id: string): Promise<ActivityLogItem> {
  return apiRequest<ActivityLogItem>(`/api/v1/reports/activity-logs/${id}`);
}

export async function exportActivityLogs(
  params?: ActivityLogListParams,
): Promise<{ blob: Blob; filename: string }> {
  const qs = new URLSearchParams();
  const entries: Array<[string, string | number | undefined]> = [
    ["userId", params?.userId],
    ["userRole", params?.userRole],
    ["module", params?.module],
    ["action", params?.action],
    ["entityType", params?.entityType],
    ["entityId", params?.entityId],
    ["route", params?.route],
    ["search", params?.search],
    ["from", params?.from],
    ["to", params?.to],
  ];
  for (const [k, v] of entries) {
    if (v !== undefined && v !== "") qs.set(k, String(v));
  }
  const path = `/api/v1/reports/activity-logs/export${qs.toString() ? `?${qs}` : ""}`;

  const { getAccessToken } = await import("@/services/auth-token");
  const { getApiBase } = await import("@/services/http-client");
  const url = `${getApiBase()}${path}`;
  const headers: Record<string, string> = {};
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { method: "GET", headers, credentials: "include" });
  if (!res.ok) {
    throw new Error(`export failed (${res.status})`);
  }
  const blob = await res.blob();
  const disposition = res.headers.get("content-disposition") ?? "";
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  return {
    blob,
    filename: match?.[1] ?? `activity-log-${Date.now()}.xlsx`,
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
