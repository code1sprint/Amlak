import test from "node:test";
import assert from "node:assert/strict";
import {
  createSnowflakes,
  getSnowflakeCount,
  getSnowflakeFillStyle,
  resolveCanAnimateSnow,
  shouldAnimateSnow,
  stepSnowflakes,
} from "./christmas-snow-utils.ts";

test("getSnowflakeCount scales down on mobile viewports and caps desktop density", () => {
  assert.equal(getSnowflakeCount(375), 18);
  assert.equal(getSnowflakeCount(767), 18);
  assert.equal(getSnowflakeCount(1280), 34);
  assert.equal(getSnowflakeCount(1920), 42);
});

test("shouldAnimateSnow stops animation on reduced-motion or hidden tab", () => {
  assert.equal(shouldAnimateSnow(false, false), true);
  assert.equal(shouldAnimateSnow(true, false), false);
  assert.equal(shouldAnimateSnow(false, true), false);
  assert.equal(shouldAnimateSnow(true, true), false);
});

test("getSnowflakeFillStyle provides subtle visible contrast in both light and dark modes", () => {
  const light = getSnowflakeFillStyle(false, 0.5);
  const dark = getSnowflakeFillStyle(true, 0.5);
  assert.notEqual(light, dark);
  assert.match(light, /rgba\(/);
  assert.match(dark, /rgba\(/);
});

test("stepSnowflakes advances flakes downward and wraps at bottom edge", () => {
  const flakes = createSnowflakes(5, 800, 600, () => 0.5);
  assert.equal(flakes.length, 5);
  flakes[0]!.y = 605;
  stepSnowflakes(flakes, 800, 600, 0.1, 1.0);
  assert.ok(flakes[0]!.y < 20, "flake past bottom edge should wrap back to top");
});

test("resolveCanAnimateSnow stays false until client motion and visibility state have synced", () => {
  assert.equal(resolveCanAnimateSnow(false, false, false), false);
  assert.equal(resolveCanAnimateSnow(true, false, false), true);
  assert.equal(resolveCanAnimateSnow(true, true, false), false);
  assert.equal(resolveCanAnimateSnow(true, false, true), false);
});
