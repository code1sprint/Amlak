import {
  DealPartyRole,
  DealStatus,
  DealType,
  normalizeDealStatus,
  type Deal,
} from "@/types";

/** Allowed Deal status transitions (mirrors Backend state machine). */
export const DEAL_TRANSITIONS: Record<DealStatus, DealStatus[]> = {
  [DealStatus.OPEN]: [DealStatus.CLOSED, DealStatus.CANCELLED],
  [DealStatus.CLOSED]: [],
  [DealStatus.CANCELLED]: [],
};

export function allowedDealTransitions(from: DealStatus | string): DealStatus[] {
  return DEAL_TRANSITIONS[normalizeDealStatus(from)] ?? [];
}

export function isDealTerminal(status: DealStatus | string): boolean {
  const s = normalizeDealStatus(status);
  return s === DealStatus.CLOSED || s === DealStatus.CANCELLED;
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

/** Soft UX checklist before calling transition (Backend is source of truth). */
export function transitionBlockers(
  deal: Deal,
  toStatus: DealStatus,
): string[] {
  const blockers: string[] = [];
  const target = normalizeDealStatus(toStatus);

  if (target === DealStatus.CLOSED) {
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

  if (target === DealStatus.OPEN) {
    if (!deal.propertyId) blockers.push("ملک انتخاب نشده است");
    if (!hasRole(deal, demandRoles(deal.type))) {
      blockers.push("طرف تقاضا ثبت نشده است");
    }
  }

  return blockers;
}
