import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultMobileWorkbenchBucket,
  visibleWorkbenchColumns,
} from "./workbench-mobile-state.ts";

test("defaults mobile workbench to overdue when overdue items exist, else today, else all", () => {
  assert.equal(
    defaultMobileWorkbenchBucket({
      overdue: [{} as never],
      today: [{} as never],
      tomorrow: [],
    }),
    "overdue",
  );
  assert.equal(
    defaultMobileWorkbenchBucket({
      overdue: [],
      today: [{} as never],
      tomorrow: [],
    }),
    "today",
  );
  assert.equal(
    defaultMobileWorkbenchBucket({
      overdue: [],
      today: [],
      tomorrow: [{} as never],
    }),
    "all",
  );
});

test("filters visible columns on mobile according to selected bucket", () => {
  const cols = { overdue: [], today: [], tomorrow: [], later: [] };
  assert.deepEqual(visibleWorkbenchColumns(cols, "all"), [
    "overdue",
    "today",
    "tomorrow",
  ]);
  assert.deepEqual(visibleWorkbenchColumns(cols, "today"), ["today"]);
});
