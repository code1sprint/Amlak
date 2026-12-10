import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jiti = createJiti(import.meta.url, {
  alias: {
    "@": path.resolve(__dirname, "../../"),
  },
});

const { DealStatus } = jiti("../../types/index.ts") as typeof import("../../types/index.ts");
const { countDealsByStage, resolveActiveKanbanStage } = jiti(
  "./kanban-mobile-state.ts",
) as typeof import("./kanban-mobile-state.ts");

test("falls back to first stage when selected stage is hidden (e.g. CANCELLED toggled off)", () => {
  const active = resolveActiveKanbanStage(DealStatus.CANCELLED, [
    DealStatus.OPEN,
    DealStatus.CLOSED,
  ]);
  assert.equal(active, DealStatus.OPEN);
});

test("counts deals per stage deterministically", () => {
  const counts = countDealsByStage(
    [{ status: DealStatus.OPEN }, { status: DealStatus.OPEN }],
    [DealStatus.OPEN, DealStatus.CLOSED],
  );
  assert.equal(counts[DealStatus.OPEN], 2);
  assert.equal(counts[DealStatus.CLOSED], 0);
});
