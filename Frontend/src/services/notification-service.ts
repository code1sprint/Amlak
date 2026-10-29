/**
 * AMLAK CRM — staff inbox + Web Push preferences.
 */

import { apiRequest } from "@/services/http-client";

export type NotificationType =
  | "lead.assigned"
  | "deal.assigned"
  | "deal.collaborator_added"
  | "activity.assigned"
  | "activity.overdue"
  | "activity.soon"
  | "lead.sla_warning"
  | "lead.sla_breach"
  | "lead.lost"
  | "deal.lost"
  | "deal.milestone"
  | "property.status"
  | "sms.failed"
  | "manager.digest"
  | "manager.manual"
  | "manager.kpi_brief"
  | "chat.message";

export type NotificationChannel = "off" | "in_app" | "in_app_push";

export interface StaffNotification {
  id: string;
  userId: string;
  type: NotificationType | string;
  priority: string;
  title: string;
  body: string;
  entityType?: string;
  entityId?: string;
  href: string;
  dedupeKey?: string;
  actorUserId?: string;
  readAt: string | null;
  seenAt: string | null;
  createdAt: string;
  inApp: boolean;
  push: boolean;
  meta?: Record<string, unknown>;
}

export interface NotificationListResponse {
  data: StaffNotification[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface QuietHours {
  enabled: boolean;
  timezone: string;
  days: number[];
  start: string;
  end: string;
}

export interface NotificationPreferences {
  userId: string;
  types: Record<string, NotificationChannel>;
  quietHours: QuietHours;
  updatedAt: string;
}

export interface VapidPublicKey {
  publicKey: string;
  configured: boolean;
}

export const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  "lead.assigned": "ارجاع سرنخ",
  "deal.assigned": "ارجاع معامله",
  "deal.collaborator_added": "همکاری در معامله",
  "activity.assigned": "ارجاع فعالیت",
  "activity.overdue": "پیگیری سررسید گذشته",
  "activity.soon": "قرار نزدیک",
  "lead.sla_warning": "هشدار SLA پاسخ اول",
  "lead.sla_breach": "نقض SLA پاسخ اول",
  "lead.lost": "سرنخ ازدست‌رفته",
  "deal.lost": "معامله لغو‌شده",
  "deal.milestone": "مرحله معامله",
  "property.status": "وضعیت فایل",
  "sms.failed": "شکست پیامک",
  "manager.digest": "خلاصه صبحگاهی مدیر",
  "manager.manual": "اعلان مدیر",
  "manager.kpi_brief": "بریف صبح KPI",
  "chat.message": "پیام‌های چت همکاران",
};

export async function listNotifications(
  page = 1,
  limit = 20,
  opts?: { unread?: boolean },
) {
  return apiRequest<NotificationListResponse>("/api/v1/notifications", {
    query: { page, limit, unread: opts?.unread ? true : undefined },
  });
}

export async function getUnreadCount() {
  return apiRequest<{ count: number }>("/api/v1/notifications/unread-count");
}

export async function markNotificationRead(id: string) {
  return apiRequest<StaffNotification>(`/api/v1/notifications/${id}/read`, {
    method: "POST",
  });
}

export async function markAllNotificationsRead() {
  return apiRequest<{ updated: number }>("/api/v1/notifications/read-all", {
    method: "POST",
  });
}

export async function getNotificationPreferences() {
  return apiRequest<NotificationPreferences>("/api/v1/notifications/preferences");
}

export async function updateNotificationPreferences(input: {
  types?: Record<string, NotificationChannel>;
  quietHours?: Partial<QuietHours>;
}) {
  return apiRequest<NotificationPreferences>("/api/v1/notifications/preferences", {
    method: "PUT",
    body: input,
  });
}

export async function getVapidPublicKey() {
  return apiRequest<VapidPublicKey>("/api/v1/notifications/vapid-public-key");
}

export async function subscribePush(input: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string;
}) {
  return apiRequest<{ id: string; endpoint: string; createdAt: string }>(
    "/api/v1/notifications/push-subscribe",
    { method: "POST", body: input },
  );
}

export async function getManualQuota() {
  return apiRequest<{ limit: number; used: number; remaining: number }>(
    "/api/v1/notifications/manual-quota",
  );
}

export async function sendManualNotification(input: {
  recipientUserIds?: string[];
  role?: "CONSULTANT" | "ASSISTANT" | "MANAGER";
  allActive?: boolean;
  title: string;
  body: string;
  href?: string;
  entityType?: "lead" | "deal" | "property";
  entityId?: string;
}) {
  return apiRequest<{ sent: number; remainingToday: number }>(
    "/api/v1/notifications/manual",
    { method: "POST", body: input },
  );
}

export async function unsubscribePush(endpoint: string) {
  return apiRequest<{ ok: boolean }>("/api/v1/notifications/push-subscribe", {
    method: "DELETE",
    body: { endpoint },
  });
}
