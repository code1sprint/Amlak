/**
 * AMLAK CRM — SMS service (sms.ir appointment reminders).
 */

import { apiRequest } from "@/services/http-client";

export interface SmsSettings {
  id: string;
  enabled: boolean;
  templateId: number;
  /** Staff/consultant/super-admin verify template (NAME, DATE, TIME, CUSTOMER_NAME, ACTIVITY_TYPE). */
  staffTemplateId: number;
  lineNumber: number;
  senderName: string;
  reminderOffsetMin: number;
  allowedIp: string;
  apiKeyConfigured: boolean;
  /**
   * Effective API key (panel || env) — returned only on SUPER_ADMIN settings GET/PUT
   * so the password input can bind a real value (dots / reveal).
   */
  apiKey?: string;
  /** Masked key for summary display (e.g. ••••abcd). */
  apiKeyMasked?: string;
  /** True when a key is stored in panel DB (not env-only). */
  apiKeyFromPanel?: boolean;
  baseUrl: string;
  keyType: string;
  createdAt: string;
  updatedAt: string;
}

export type UpdateSmsSettingsInput = Partial<{
  enabled: boolean;
  templateId: number;
  staffTemplateId: number;
  lineNumber: number;
  senderName: string;
  reminderOffsetMin: number;
  allowedIp: string;
  /** Non-empty updates the stored key; omit/empty keeps existing. */
  apiKey: string;
  /** Explicitly wipe the DB-stored key (env fallback may still apply). */
  clearApiKey: boolean;
}>;

export interface SmsCredit {
  credit: number;
}

export interface SmsLog {
  id: string;
  kind: string;
  status: string;
  mobile: string;
  recipientName: string;
  /** customer | consultant | super_admin */
  recipientType?: string;
  templateId: number;
  params: Record<string, string>;
  bodyPreview: string;
  messageId?: number;
  cost?: number;
  providerStatus?: number;
  providerMsg?: string;
  error?: string;
  sentByUserId: string;
  sentByName: string;
  sentByRole: string;
  customerId?: string;
  customerName?: string;
  activityId?: string;
  consultantUserId?: string;
  appointmentAt?: string;
  scheduledFor?: string | null;
  createdAt: string;
  sentAt?: string | null;
  updatedAt: string;
}

export interface SmsStats {
  total: number;
  sent: number;
  failed: number;
  pending: number;
}

export interface SmsPreviewRequest {
  customerId?: string;
  customerName: string;
  mobile: string;
  secondPartyCustomerId?: string;
  secondPartyName?: string;
  secondPartyMobile?: string;
  secondPartyRole?: string;
  consultantId?: string;
  consultantName?: string;
  consultantMobile?: string;
  appointmentAt: string;
  dateJalali: string;
  timeJalali: string;
  activityId?: string;
  activityType?: string;
  sendReminder?: boolean;
  /** حضور حتمی مدیر ارشد — include SA in staff SMS. */
  notifySuperAdmin?: boolean;
}

export interface SmsStaffRecipientPreview {
  name: string;
  mobile?: string;
  role: string;
  willSend: boolean;
  skippedReason?: string;
}

export interface SmsPreviewResponse {
  enabled: boolean;
  mobile: string;
  recipientName: string;
  secondPartyMobile?: string;
  secondPartyName?: string;
  secondPartyRole?: string;
  willSendSecondParty?: boolean;
  secondPartySkippedReason?: string;
  secondPartyBodyPreview?: string;
  consultantMobile?: string;
  consultantName?: string;
  willSendConsultant?: boolean;
  consultantSkippedReason?: string;
  willSendSuperAdmins?: boolean;
  staffRecipients?: SmsStaffRecipientPreview[];
  templateId: number;
  staffTemplateId: number;
  params: Record<string, string>;
  bodyPreview: string;
  consultantBodyPreview?: string;
  staffBodyPreview?: string;
  appointmentAt: string;
  reminderAt?: string | null;
  willSendConfirm: boolean;
  willSendReminder: boolean;
  /** True when appointment is closer than reminder offset (e.g. &lt; 1h). */
  reminderSkippedNear?: boolean;
  estimatedCostHint: string;
  warning?: string;
}

export interface SmsScheduleRequest extends SmsPreviewRequest {
  confirmed: boolean;
}

export interface SmsScheduleResponse {
  confirmation: SmsLog;
  reminder?: SmsLog;
  secondPartyConfirmation?: SmsLog;
  secondPartyReminder?: SmsLog;
  secondPartySkippedReason?: string;
  consultantConfirmation?: SmsLog;
  consultantReminder?: SmsLog;
  consultantSkippedReason?: string;
  superAdminConfirmations?: SmsLog[];
  superAdminReminders?: SmsLog[];
  superAdminSkippedReasons?: string[];
  staffSkippedReasons?: string[];
}

export async function getSmsSettings(): Promise<SmsSettings> {
  return apiRequest<SmsSettings>("/api/v1/sms/settings");
}

export async function updateSmsSettings(
  data: UpdateSmsSettingsInput,
): Promise<SmsSettings> {
  return apiRequest<SmsSettings>("/api/v1/sms/settings", {
    method: "PUT",
    body: data,
  });
}

export async function getSmsCredit(): Promise<SmsCredit> {
  return apiRequest<SmsCredit>("/api/v1/sms/credit");
}

export async function getSmsStats(): Promise<SmsStats> {
  return apiRequest<SmsStats>("/api/v1/sms/stats");
}

export async function listSmsLogs(params?: {
  page?: number;
  limit?: number;
  status?: string;
  kind?: string;
  search?: string;
  onlyMine?: boolean;
}): Promise<{ data: SmsLog[]; total: number; page: number; limit: number }> {
  return apiRequest("/api/v1/sms/logs", { query: params });
}

export async function previewAppointmentSms(
  data: SmsPreviewRequest,
): Promise<SmsPreviewResponse> {
  return apiRequest<SmsPreviewResponse>("/api/v1/sms/appointments/preview", {
    method: "POST",
    body: data,
  });
}

export async function scheduleAppointmentSms(
  data: SmsScheduleRequest,
): Promise<SmsScheduleResponse> {
  return apiRequest<SmsScheduleResponse>("/api/v1/sms/appointments", {
    method: "POST",
    body: data,
  });
}

export async function cancelAppointmentSms(
  activityId: string,
): Promise<{ cancelled: number }> {
  return apiRequest(`/api/v1/sms/appointments/${activityId}/cancel`, {
    method: "POST",
  });
}

export async function retrySmsLog(id: string): Promise<SmsLog> {
  return apiRequest<SmsLog>(`/api/v1/sms/logs/${id}/retry`, {
    method: "POST",
  });
}
