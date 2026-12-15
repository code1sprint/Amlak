import test from "node:test";
import assert from "node:assert/strict";
import {
  CHRISTMAS_MELODY,
  CHRISTMAS_MELODY_BPM,
  beatsToSeconds,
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

test("beatsToSeconds converts beats accurately for the melody tempo", () => {
  assert.equal(beatsToSeconds(1, 120), 0.5);
  assert.equal(beatsToSeconds(2, 120), 1);
  assert.ok(beatsToSeconds(1, CHRISTMAS_MELODY_BPM) > 0.4);
});

test("CHRISTMAS_MELODY contains valid pitched notes and rests for Jingle Bells + We Wish You a Merry Christmas", () => {
  assert.ok(CHRISTMAS_MELODY.length >= 45);
  for (const note of CHRISTMAS_MELODY) {
    assert.ok(note.beats > 0, "every note/rest must have positive duration");
    assert.ok(
      note.freq === 0 || (note.freq >= 200 && note.freq <= 2000),
      `frequency ${note.freq} should be a rest (0) or audible music-box pitch`,
    );
  }
});
