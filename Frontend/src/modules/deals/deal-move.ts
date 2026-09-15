/**
 * Shared Deal status-move helpers for detail page + Kanban board.
 * Soft blockers use full Deal (fetched when only a list row is available).
 */

import { DealStatus, type Deal, type DealListItem } from "@/types";
import * as dealService from "@/services/deal-service";
import {
  allowedDealTransitions,
  transitionBlockers,
} from "@/modules/deals/deal-transitions";

export type DealMoveGate =
  | { kind: "ok"; deal: Deal; toStatus: DealStatus }
  | { kind: "cancel"; deal: Deal }
  | { kind: "confirm-close"; deal: Deal }
  | { kind: "blocked"; deal: Deal; blockers: string[] }
  | { kind: "forbidden"; message: string }
  | { kind: "invalid"; message: string };

/** Resolve whether a move can proceed, needs a dialog, or should stop. */
export async function prepareDealMove(
  dealOrId: Deal | DealListItem | string,
  toStatus: DealStatus,
): Promise<DealMoveGate> {
  let deal: Deal | null =
    typeof dealOrId === "string"
      ? null
      : "parties" in dealOrId && Array.isArray(dealOrId.parties)
        ? (dealOrId as Deal)
        : null;

  const id =
    typeof dealOrId === "string"
      ? dealOrId
      : dealOrId.id;

  if (!deal) {
    deal = await dealService.getDealById(id);
  }
  if (!deal) {
    return { kind: "invalid", message: "معامله یافت نشد" };
  }

  if (deal.status === toStatus) {
    return { kind: "invalid", message: "معامله هم‌اکنون در این وضعیت است" };
  }

  const allowed = allowedDealTransitions(deal.status);
  if (!allowed.includes(toStatus)) {
    return {
      kind: "forbidden",
      message: "این تغییر وضعیت مجاز نیست",
    };
  }

  if (toStatus === DealStatus.CANCELLED) {
    return { kind: "cancel", deal };
  }

  const blockers = transitionBlockers(deal, toStatus);
  if (blockers.length > 0) {
    return { kind: "blocked", deal, blockers };
  }

  if (toStatus === DealStatus.CLOSED) {
    return { kind: "confirm-close", deal };
  }

  return { kind: "ok", deal, toStatus };
}

export async function executeDealTransition(
  dealId: string,
  toStatus: DealStatus,
  cancelReason?: string,
): Promise<Deal> {
  return dealService.transitionDeal(dealId, {
    toStatus,
    cancelReason,
  });
}

/** Targets shown in a board card move menu (excludes current). */
export function moveTargetsFromStatus(from: DealStatus): DealStatus[] {
  return allowedDealTransitions(from);
}
