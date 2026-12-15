import { apiRequest } from "@/services/http-client";

export interface CreditSourceGrant {
  id: string;
  description: string;
  amount_irt: string;
  remaining_irt: string;
  end_date: string;
  allowed_services: string[];
  scope_details?: Record<string, unknown>;
}

export interface CreditSourcePackage {
  id: string;
  template_id: string;
  name: string;
  description: string;
  amount_irt: string;
  remaining_irt: string;
  end_date: string;
  allowed_services: string[];
  scope_details?: Record<string, unknown>;
}

export interface CreditSources {
  grants: CreditSourceGrant[];
  packages: CreditSourcePackage[];
}

export interface AICredit {
  limit: number;
  remaining_irt: number;
  remaining_unit: number;
  total_unit: number;
  exchange_rate: number;
  account_tier: number;
  credit_sources: CreditSources;
}

export interface AISummaryItem {
  model?: string;
  provider?: string;
  date?: string;
  hour?: string;
  count: number;
  total_tokens: number;
  total_cost_unit: string | number;
  total_cost_irt: string | number;
}

export interface AISummaryPeriod {
  start: string;
  end: string;
  hours: number;
}

export interface AISummaryTotals {
  transactions: number;
  tokens: {
    total: number;
    prompt: number;
    completion: number;
    reasoning: number;
    cached: number;
  };
  cost: {
    unit: string;
    paid_unit: string;
    paid_irt: string;
    paid_grant_irt: string;
  };
}

export interface AISummary {
  summary: AISummaryItem[];
  totals?: AISummaryTotals;
  period?: AISummaryPeriod;
}

export interface TransactionTokens {
  total: number;
  prompt: number;
  completion: number;
  reasoning: number;
  cached: number;
}

export interface AITransaction {
  id: string;
  created_at: string;
  requested_at: string;
  model: string;
  provider: string;
  status_code: number;
  stream: boolean;
  tokens: TransactionTokens;
  safety_identifier?: string | null;
}

export interface AITransactionsResponse {
  transactions: AITransaction[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export async function getAICredit(refresh = false): Promise<AICredit> {
  const query = refresh ? { refresh: "true" } : undefined;
  return apiRequest<AICredit>("/api/v1/admin/ai-usage/credit", { query });
}

export async function getAISummary(params?: {
  hours_ago?: number;
  start_date?: string;
  end_date?: string;
  group_by?: string;
  refresh?: boolean;
}): Promise<AISummary> {
  const query: Record<string, string> = {};
  if (params?.hours_ago) query.hours_ago = String(params.hours_ago);
  if (params?.start_date) query.start_date = params.start_date;
  if (params?.end_date) query.end_date = params.end_date;
  if (params?.group_by) query.group_by = params.group_by;
  if (params?.refresh) query.refresh = "true";

  return apiRequest<AISummary>("/api/v1/admin/ai-usage/summary", { query });
}

export async function getAITransactions(params?: {
  hours_ago?: number;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
  model?: string;
  status_code?: number;
  refresh?: boolean;
}): Promise<AITransactionsResponse> {
  const query: Record<string, string> = {};
  if (params?.hours_ago) query.hours_ago = String(params.hours_ago);
  if (params?.start_date) query.start_date = params.start_date;
  if (params?.end_date) query.end_date = params.end_date;
  if (params?.page) query.page = String(params.page);
  if (params?.page_size) query.page_size = String(params.page_size);
  if (params?.model) query.model = params.model;
  if (params?.status_code) query.status_code = String(params.status_code);
  if (params?.refresh) query.refresh = "true";

  return apiRequest<AITransactionsResponse>("/api/v1/admin/ai-usage/transactions", { query });
}

export interface AISettings {
  apiKeyConfigured: boolean;
  apiKeyMasked?: string;
  apiKeyFromPanel: boolean;
}

export interface UpdateAISettingsPayload {
  apiKey?: string;
  clearApiKey?: boolean;
}

export async function getAISettings(): Promise<AISettings> {
  return apiRequest<AISettings>("/api/v1/admin/ai-usage/settings");
}

export async function updateAISettings(payload: UpdateAISettingsPayload): Promise<AISettings> {
  return apiRequest<AISettings>("/api/v1/admin/ai-usage/settings", {
    method: "PUT",
    body: payload,
  });
}
