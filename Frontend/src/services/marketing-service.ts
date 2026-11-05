/**
 * AMLAK CRM — Marketing & SMS Campaign Service
 */

import type {
  CampaignDetail,
  CampaignRecipient,
  MarketingCampaign,
  MarketingSettings,
  MarketingStats,
  MessageTemplate,
  PaginatedResponse,
} from "@/types";
import { apiRequest } from "@/services/http-client";

export interface SendBulkInput {
  title: string;
  lineNumber: string;
  messageText: string;
  templateId?: string;
  recipients: {
    customerId?: string;
    customerName?: string;
    mobile: string;
  }[];
  sendDateTime?: number | null; // Unix timestamp in seconds
}

export interface SendLikeToLikeInput {
  title: string;
  lineNumber: string;
  templateId?: string;
  recipients: {
    customerId?: string;
    customerName?: string;
    mobile: string;
    messageText: string;
  }[];
  sendDateTime?: number | null;
}

export interface CampaignQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  type?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: string;
}

export interface RecipientQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: string;
}

export async function getMarketingStats(): Promise<MarketingStats> {
  return apiRequest<MarketingStats>("/api/v1/marketing/stats");
}

export async function getSMSCredit(): Promise<{ credit: number }> {
  return apiRequest<{ credit: number }>("/api/v1/marketing/credit");
}

export async function getSMSLines(): Promise<{ lines: string[] }> {
  return apiRequest<{ lines: string[] }>("/api/v1/marketing/lines");
}

export async function getMarketingSettings(): Promise<MarketingSettings> {
  return apiRequest<MarketingSettings>("/api/v1/marketing/settings");
}

export async function updateMarketingSettings(data: {
  apiKey?: string;
  baseUrl?: string;
  defaultLine?: string;
}): Promise<MarketingSettings> {
  return apiRequest<MarketingSettings>("/api/v1/marketing/settings", {
    method: "PUT",
    body: data,
  });
}

export async function sendBulkCampaign(
  data: SendBulkInput,
): Promise<CampaignDetail> {
  return apiRequest<CampaignDetail>("/api/v1/marketing/campaigns/send-bulk", {
    method: "POST",
    body: data,
  });
}

export async function sendLikeToLikeCampaign(
  data: SendLikeToLikeInput,
): Promise<CampaignDetail> {
  return apiRequest<CampaignDetail>(
    "/api/v1/marketing/campaigns/send-like-to-like",
    {
      method: "POST",
      body: data,
    },
  );
}

export async function getCampaigns(
  params?: CampaignQueryParams,
): Promise<PaginatedResponse<MarketingCampaign>> {
  return apiRequest<PaginatedResponse<MarketingCampaign>>(
    "/api/v1/marketing/campaigns",
    {
      query: {
        page: params?.page,
        limit: params?.limit,
        search: params?.search,
        type: params?.type,
        status: params?.status,
        sortBy: params?.sortBy,
        sortOrder: params?.sortOrder,
      },
    },
  );
}

export async function getCampaignById(id: string): Promise<CampaignDetail> {
  return apiRequest<CampaignDetail>(`/api/v1/marketing/campaigns/${id}`);
}

export async function getCampaignRecipients(
  campaignId: string,
  params?: RecipientQueryParams,
): Promise<PaginatedResponse<CampaignRecipient>> {
  return apiRequest<PaginatedResponse<CampaignRecipient>>(
    `/api/v1/marketing/campaigns/${campaignId}/recipients`,
    {
      query: {
        page: params?.page,
        limit: params?.limit,
        search: params?.search,
        status: params?.status,
        sortBy: params?.sortBy,
        sortOrder: params?.sortOrder,
      },
    },
  );
}

export async function retryCampaign(
  campaignId: string,
  recipientIds?: string[],
): Promise<CampaignDetail> {
  return apiRequest<CampaignDetail>(
    `/api/v1/marketing/campaigns/${campaignId}/retry`,
    {
      method: "POST",
      body: { recipientIds: recipientIds ?? [] },
    },
  );
}

export async function cancelScheduledCampaign(
  campaignId: string,
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    `/api/v1/marketing/campaigns/${campaignId}/cancel-scheduled`,
    {
      method: "DELETE",
    },
  );
}

export async function syncDeliveryStatus(
  campaignId: string,
): Promise<CampaignDetail> {
  return apiRequest<CampaignDetail>(
    `/api/v1/marketing/campaigns/${campaignId}/sync-delivery`,
    {
      method: "POST",
    },
  );
}

export async function downloadRecipientsCSV(
  campaignId: string,
): Promise<void> {
  const url = `/api/v1/marketing/campaigns/${campaignId}/export`;
  // Trigger standard browser download
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `campaign-${campaignId}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function getMessageTemplates(
  search?: string,
  usageType?: string,
): Promise<MessageTemplate[]> {
  return apiRequest<MessageTemplate[]>("/api/v1/marketing/templates", {
    query: { search, usageType },
  });
}

export async function getMessageTemplateById(
  id: string,
): Promise<MessageTemplate> {
  return apiRequest<MessageTemplate>(`/api/v1/marketing/templates/${id}`);
}

export async function createMessageTemplate(data: {
  title: string;
  text: string;
  description?: string;
  usageType?: string;
}): Promise<MessageTemplate> {
  return apiRequest<MessageTemplate>("/api/v1/marketing/templates", {
    method: "POST",
    body: data,
  });
}

export async function updateMessageTemplate(
  id: string,
  data: {
    title: string;
    text: string;
    description?: string;
    usageType?: string;
  },
): Promise<MessageTemplate> {
  return apiRequest<MessageTemplate>(`/api/v1/marketing/templates/${id}`, {
    method: "PUT",
    body: data,
  });
}

export async function deleteMessageTemplate(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/marketing/templates/${id}`, {
    method: "DELETE",
  });
}
