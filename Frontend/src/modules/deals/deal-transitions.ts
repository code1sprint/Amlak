import {
  DealContractStatus,
  DealDocumentType,
  DealPartyRole,
  DealStatus,
  DealType,
  type Deal,
} from "@/types";

/** Allowed Deal status transitions (mirrors Backend state machine). */
export const DEAL_TRANSITIONS: Record<DealStatus, DealStatus[]> = {
  [DealStatus.DRAFT]: [DealStatus.ACTIVE_NEGOTIATION, DealStatus.CANCELLED],
  [DealStatus.ACTIVE_NEGOTIATION]: [
    DealStatus.AGREED,
    DealStatus.CANCELLED,
    DealStatus.DRAFT,
  ],
  [DealStatus.AGREED]: [
    DealStatus.CONTRACT_PENDING,
    DealStatus.UNDER_CONTRACT,
    DealStatus.CANCELLED,
    DealStatus.ACTIVE_NEGOTIATION,
  ],
  [DealStatus.CONTRACT_PENDING]: [
    DealStatus.UNDER_CONTRACT,
    DealStatus.AGREED,
    DealStatus.CANCELLED,
  ],
  [DealStatus.UNDER_CONTRACT]: [
    DealStatus.CLOSED,
    DealStatus.CANCELLED,
    DealStatus.CONTRACT_PENDING,
  ],
  [DealStatus.CLOSED]: [],
  [DealStatus.CANCELLED]: [],
};

export function allowedDealTransitions(from: DealStatus): DealStatus[] {
  return DEAL_TRANSITIONS[from] ?? [];
}

export function isDealTerminal(status: DealStatus): boolean {
  return status === DealStatus.CLOSED || status === DealStatus.CANCELLED;
}

function hasRole(deal: Deal, roles: DealPartyRole[]): boolean {
  return deal.parties.some(
    (p) => roles.includes(p.role) && Boolean(p.customerId),
  );
}

function demandRoles(type: DealType): DealPartyRole[] {
  if (type === DealType.RENT) return [DealPartyRole.TENANT];
  if (type === DealType.PARTICIPATION) {
    return [DealPartyRole.PARTICIPATION_PARTNER];
  }
  return [DealPartyRole.BUYER];
}

function supplyRoles(type: DealType): DealPartyRole[] {
  if (type === DealType.RENT) return [DealPartyRole.LANDLORD];
  if (type === DealType.PARTICIPATION) return [];
  return [DealPartyRole.SELLER];
}

function hasAgreedAmount(deal: Deal): boolean {
  if (deal.type === DealType.PARTICIPATION) return true;
  if (deal.type === DealType.RENT) {
    return (
      (deal.financials.mortgageAmount ?? 0) > 0 ||
      (deal.financials.rentAmount ?? 0) > 0
    );
  }
  return (deal.financials.agreedPrice ?? 0) > 0;
}

function hasContractEvidence(deal: Deal): boolean {
  if (
    deal.contract.status === DealContractStatus.SIGNED ||
    deal.contract.status === DealContractStatus.REGISTERED
  ) {
    return true;
  }
  return deal.documents.some(
    (d) => d.type === DealDocumentType.CONTRACT && Boolean(d.fileUrl),
  );
}

/** Soft UX checklist before calling transition (Backend is source of truth). */
export function transitionBlockers(
  deal: Deal,
  toStatus: DealStatus,
): string[] {
  const blockers: string[] = [];

  const needsCore =
    toStatus === DealStatus.AGREED ||
    toStatus === DealStatus.CONTRACT_PENDING ||
    toStatus === DealStatus.UNDER_CONTRACT ||
    toStatus === DealStatus.CLOSED;

  if (needsCore) {
    if (!deal.propertyId) blockers.push("ملک انتخاب نشده است");
    if (!hasRole(deal, demandRoles(deal.type))) {
      blockers.push("طرف تقاضا ثبت نشده است");
    }
    if (
      deal.type !== DealType.PARTICIPATION &&
      !hasRole(deal, supplyRoles(deal.type))
    ) {
      blockers.push("طرف عرضه (مالک) ثبت نشده است — معمولاً با انتخاب ملک پر می‌شود");
    }
    if (!hasAgreedAmount(deal)) {
      blockers.push(
        deal.type === DealType.RENT
          ? "رهن یا اجاره توافقی را تکمیل کنید"
          : "مبلغ توافقی را تکمیل کنید",
      );
    }
  }

  if (
    toStatus === DealStatus.UNDER_CONTRACT &&
    !hasContractEvidence(deal)
  ) {
    blockers.push("وضعیت قرارداد را امضا‌شده کنید یا فایل قرارداد پیوست کنید");
  }

  if (toStatus === DealStatus.ACTIVE_NEGOTIATION) {
    if (!deal.propertyId) blockers.push("ملک انتخاب نشده است");
    if (!hasRole(deal, demandRoles(deal.type))) {
      blockers.push("طرف تقاضا ثبت نشده است");
    }
  }

  return blockers;
}
