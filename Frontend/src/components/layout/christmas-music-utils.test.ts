import test from "node:test";
import assert from "node:assert/strict";
import {
  CHRISTMAS_AUDIO_SRC,
  CHRISTMAS_AUDIO_VOLUME,
  getChristmasMusicA11y,
} from "./christmas-music-utils.ts";

test("getChristmasMusicA11y returns Persian labels and aria-pressed", () => {
  assert.deepEqual(getChristmasMusicA11y(false), {
    label: "پخش موزیک کریسمسی",
    ariaPressed: false,
  });
  assert.deepEqual(getChristmasMusicA11y(true), {
    label: "قطع کردن موزیک کریسمسی",
    ariaPressed: true,
  });
});

test("CHRISTMAS_AUDIO_SRC points to local public MP3 with gentle default volume", () => {
  assert.ok(CHRISTMAS_AUDIO_SRC.startsWith("/audio/"));
  assert.ok(CHRISTMAS_AUDIO_SRC.endsWith(".mp3"));
  assert.ok(CHRISTMAS_AUDIO_VOLUME > 0 && CHRISTMAS_AUDIO_VOLUME <= 0.4);
});
