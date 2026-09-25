/**
 * AMLAK CRM — Create-deal entry helpers (deep links into /deals)
 */

import { isCrmManagerRole } from "@/lib/crm-access";
import { DealType, LeadIntent, PropertyStatus } from "@/types";

export type CreateDealPrefill = {
  leadId?: string;
  propertyId?: string;
  customerId?: string;
  type?: DealType;
};

export function dealTypeFromLeadIntent(intent: LeadIntent): DealType {
  return intent === LeadIntent.RENT ? DealType.RENT : DealType.SALE;
}

export function parseDealTypeParam(
  raw: string | null | undefined,
): DealType | undefined {
  if (!raw) return undefined;
  return (Object.values(DealType) as string[]).includes(raw)
    ? (raw as DealType)
    : undefined;
}

/** Build `/deals?...` URL that opens create dialog with defaults. */
export function buildCreateDealHref(prefill: CreateDealPrefill): string {
  const q = new URLSearchParams();
  if (prefill.leadId) q.set("leadId", prefill.leadId);
  if (prefill.propertyId) q.set("propertyId", prefill.propertyId);
  if (prefill.customerId) q.set("customerId", prefill.customerId);
  if (prefill.type) q.set("type", prefill.type);
  q.set("new", "1");
  const qs = q.toString();
  return qs ? `/deals?${qs}` : "/deals";
}

export function isLeadOpenForDeal(stage: string): boolean {
  return stage !== "CLOSED" && stage !== "LOST";
}

export function isPropertyOpenForDeal(status: PropertyStatus): boolean {
  return (
    status === PropertyStatus.AVAILABLE ||
    status === PropertyStatus.RESERVED
  );
}

/** Only the listing consultant (not agency teammates) or a manager. */
export function canOperateDealOnProperty(
  propertyConsultantId: string | undefined | null,
  userId: string | undefined | null,
  role: string | undefined | null,
): boolean {
  if (isCrmManagerRole(role)) return true;
  const owner = propertyConsultantId?.trim();
  const me = userId?.trim();
  return Boolean(owner && me && owner === me);
}
