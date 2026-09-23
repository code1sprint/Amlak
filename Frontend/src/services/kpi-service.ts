/**
 * AMLAK CRM — KPI reports (server aggregation, v1 + incremental v2 fields).
 */

import type { KpiResponse } from "@/types";
import { apiRequest } from "@/services/http-client";

export type GetKpiParams = {
  from?: string;
  to?: string;
  consultantId?: string;
};

export async function getKpi(params?: GetKpiParams): Promise<KpiResponse> {
  return apiRequest<KpiResponse>("/api/v1/reports/kpi", {
    query: {
      from: params?.from,
      to: params?.to,
      consultantId: params?.consultantId,
    },
  });
}
