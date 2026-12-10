import { DealStatus } from "@/types";

/** Keep selected stage if still present; otherwise fall back to the first stage. */
export function resolveActiveKanbanStage(
  current: DealStatus,
  stages: readonly DealStatus[],
): DealStatus {
  if (stages.includes(current)) return current;
  return stages[0] ?? DealStatus.OPEN;
}

/** Count deals per stage in deterministic stage order. */
export function countDealsByStage(
  items: ReadonlyArray<{ status: string }>,
  stages: readonly DealStatus[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const s of stages) counts[s] = 0;
  for (const item of items) {
    if (item.status in counts) {
      counts[item.status] += 1;
    }
  }
  return counts;
}
