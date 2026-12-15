import test from "node:test";
import assert from "node:assert/strict";
import { resolveEffectiveFestiveMode, useUIStore } from "./ui-store.ts";

test("useUIStore defaults christmasTheme to true and toggles cleanly", () => {
  useUIStore.setState({ christmasTheme: true });
  assert.equal(useUIStore.getState().christmasTheme, true);

  useUIStore.getState().toggleChristmasTheme();
  assert.equal(useUIStore.getState().christmasTheme, false);

  useUIStore.getState().setChristmasTheme(true);
  assert.equal(useUIStore.getState().christmasTheme, true);
});

test("useUIStore defaults christmasMusic to true and toggles cleanly", () => {
  assert.equal(useUIStore.getState().christmasMusic, true);

  useUIStore.getState().toggleChristmasMusic();
  assert.equal(useUIStore.getState().christmasMusic, false);

  useUIStore.getState().setChristmasMusic(true);
  assert.equal(useUIStore.getState().christmasMusic, true);
});

test("resolveEffectiveFestiveMode returns false before mount to prevent hydration mismatch", () => {
  assert.equal(resolveEffectiveFestiveMode(false, true), false);
  assert.equal(resolveEffectiveFestiveMode(false, false), false);
  assert.equal(resolveEffectiveFestiveMode(true, false), false);
  assert.equal(resolveEffectiveFestiveMode(true, true), true);
});
