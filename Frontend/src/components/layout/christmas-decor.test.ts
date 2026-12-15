import test from "node:test";
import assert from "node:assert/strict";
import {
  GARLAND_BULBS,
  getChristmasToggleA11y,
} from "./christmas-decor-utils.ts";

test("getChristmasToggleA11y returns accurate Persian labels and aria-pressed", () => {
  const on = getChristmasToggleA11y(true);
  assert.equal(on.ariaPressed, true);
  assert.equal(on.label, "خاموش کردن تم کریسمسی");

  const off = getChristmasToggleA11y(false);
  assert.equal(off.ariaPressed, false);
  assert.equal(off.label, "روشن کردن تم کریسمسی");
});

test("GARLAND_BULBS uses balanced pine, warm-gold, and burgundy palette", () => {
  assert.ok(GARLAND_BULBS.length >= 9);
  const tones = new Set(GARLAND_BULBS.map((b) => b.tone));
  assert.deepEqual([...tones].sort(), ["crimson", "gold", "pine"]);
});
