/**
 * AMLAK CRM — Organizational security policy service (real API).
 */

import type { SecurityPolicy, UpdateSecurityPolicyInput } from "@/types";
import { apiRequest } from "@/services/http-client";

/** Fetch org security policy (any authenticated user). */
export async function getSecurityPolicy(): Promise<SecurityPolicy> {
  return apiRequest<SecurityPolicy>("/api/v1/security-policy");
}

/** Update org security policy (requires SETTINGS.UPDATE). */
export async function updateSecurityPolicy(
  data: UpdateSecurityPolicyInput,
): Promise<SecurityPolicy> {
  return apiRequest<SecurityPolicy>("/api/v1/security-policy", {
    method: "PUT",
    body: data,
  });
}
