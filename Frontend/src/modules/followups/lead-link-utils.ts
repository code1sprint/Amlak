/**
 * Helpers linking Activity outcomes ↔ Lead funnel stages.
 */

import { LEAD_INTENT_LABELS, LEAD_STAGE_LABELS } from "@/constants";
import {
  ActivityOutcome,
  ActivityType,
  FollowUpStatus,
  type Lead,
  type LeadStage,
} from "@/types";

/** Open funnel stages (picker + next-contact targets). */
export const ACTIVE_LEAD_STAGES: ReadonlySet<LeadStage> = new Set([
  FollowUpStatus.NEW,
  FollowUpStatus.CONTACTED,
  FollowUpStatus.INTERESTED,
  FollowUpStatus.NEGOTIATION,
]);

const STAGE_RANK: Record<string, number> = {
  [FollowUpStatus.NEW]: 0,
  [FollowUpStatus.CONTACTED]: 1,
  [FollowUpStatus.INTERESTED]: 2,
  [FollowUpStatus.NEGOTIATION]: 3,
  [FollowUpStatus.CLOSED]: 4,
  [FollowUpStatus.LOST]: 4,
};

/**
 * Suggested Lead.stage from a sales ActivityOutcome.
 * Returns null when the outcome should not push the funnel.
 */
export function suggestedLeadStageFromOutcome(
  outcome: string | null | undefined,
): LeadStage | null {
  switch (outcome) {
    case ActivityOutcome.CONNECTED:
    case ActivityOutcome.CALLBACK_REQUESTED:
      return FollowUpStatus.CONTACTED;
    case ActivityOutcome.INTERESTED:
      return FollowUpStatus.INTERESTED;
    case ActivityOutcome.VISIT_DONE:
      return FollowUpStatus.NEGOTIATION;
    case ActivityOutcome.NOT_INTERESTED:
      return FollowUpStatus.LOST;
    default:
      return null;
  }
}

/** Prefer suggested stage only if it advances (or is LOST); never demote. */
export function resolveSuggestedStage(
  current: LeadStage | string | undefined,
  suggested: LeadStage | null,
): LeadStage | null {
  if (!suggested) return null;
  if (!current) return suggested;
  if (suggested === FollowUpStatus.LOST) return suggested;
  if (current === FollowUpStatus.CLOSED || current === FollowUpStatus.LOST) {
    return null;
  }
  const curRank = STAGE_RANK[current] ?? 0;
  const nextRank = STAGE_RANK[suggested] ?? 0;
  if (nextRank > curRank) return suggested;
  return null;
}

export function isActiveLead(lead: Pick<Lead, "stage">): boolean {
  return ACTIVE_LEAD_STAGES.has(lead.stage);
}

/** Noun for «نتیجهٔ همین X» — تماس / جلسه / بازدید, else فعالیت. */
export function activityResultNoun(type: ActivityType | undefined): string {
  switch (type) {
    case ActivityType.CALL:
      return "تماس";
    case ActivityType.MEETING:
      return "جلسه";
    case ActivityType.VISIT:
      return "بازدید";
    default:
      return "فعالیت";
  }
}

export type LeadStageConsequenceMode =
  | "idle"
  | "no_change"
  | "stagnant"
  | "advance"
  | "lost";

/**
 * How completing with this outcome should present the funnel consequence.
 * `advance` / `lost` are the only modes that auto-apply a stage change.
 */
export function classifyLeadStageConsequence(
  outcome: string | null | undefined,
  current: LeadStage | string | undefined,
): {
  raw: LeadStage | null;
  resolved: LeadStage | null;
  mode: LeadStageConsequenceMode;
} {
  if (!outcome) {
    return { raw: null, resolved: null, mode: "idle" };
  }
  const raw = suggestedLeadStageFromOutcome(outcome);
  const resolved = resolveSuggestedStage(current, raw);
  if (!raw) {
    return { raw: null, resolved: null, mode: "no_change" };
  }
  if (resolved === FollowUpStatus.LOST && current !== FollowUpStatus.LOST) {
    return { raw, resolved, mode: "lost" };
  }
  if (resolved && resolved !== current) {
    return { raw, resolved, mode: "advance" };
  }
  return { raw, resolved: null, mode: "stagnant" };
}

/** Compact label for pickers / activity cards. */
export function formatLeadShortLabel(lead: Pick<Lead, "intent" | "stage" | "preferredAreas" | "source">): string {
  const intent = LEAD_INTENT_LABELS[lead.intent] ?? lead.intent;
  const stage = LEAD_STAGE_LABELS[lead.stage] ?? lead.stage;
  const area = lead.preferredAreas?.[0];
  if (area) return `${intent} · ${stage} · ${area}`;
  return `${intent} · ${stage}`;
}
