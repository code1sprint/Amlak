import test from "node:test";
import assert from "node:assert/strict";
import {
  GARLAND_BULBS,
  GARLAND_WIRE_PATH,
  MOBILE_NAV_SNOW_LAYERS,
  SNOWDRIFT_LAYERS,
  getChristmasToggleA11y,
  resolveChristmasSidebarHeaderSrc,
  splitFestiveBrandName,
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

test("GARLAND_WIRE_PATH uses explicit Q curves without upward T reflection clipping", () => {
  assert.ok(!/\bT\b/.test(GARLAND_WIRE_PATH), "must not use SVG T command that reflects upward");
  const qMatches = GARLAND_WIRE_PATH.match(/\bQ\b/g) ?? [];
  assert.equal(qMatches.length, 4);

  for (const bulb of GARLAND_BULBS) {
    assert.ok(bulb.xPercent > 0 && bulb.xPercent < 100);
    assert.ok(bulb.yOffset > 0 && bulb.yOffset < 16);
  }
});

test("SNOWDRIFT_LAYERS defines closed back-to-front snow waves for the bottom edge", () => {
  assert.equal(SNOWDRIFT_LAYERS.length, 3);
  assert.deepEqual(
    SNOWDRIFT_LAYERS.map((layer) => layer.depth),
    ["back", "mid", "front"],
  );
  for (const layer of SNOWDRIFT_LAYERS) {
    assert.ok(layer.path.startsWith("M 0 "));
    assert.ok(layer.path.endsWith("L 1440 64 L 0 64 Z"));
  }
});


test("splitFestiveBrandName separates leading Amlak prefix from brand highlight", () => {
  assert.deepEqual(splitFestiveBrandName("املاک پالیز"), {
    prefix: "پنل املاک",
    highlight: "پالیز",
  });
  assert.deepEqual(splitFestiveBrandName("املاک بزرگ پالیز"), {
    prefix: "پنل املاک",
    highlight: "بزرگ پالیز",
  });
  assert.deepEqual(splitFestiveBrandName("پالیز"), {
    prefix: "پنل",
    highlight: "پالیز",
  });
});

test("splitFestiveBrandName falls back to Persian Paliz label when agency name is Latin", () => {
  assert.deepEqual(splitFestiveBrandName("PALIZ"), {
    prefix: "پنل املاک",
    highlight: "پالیز",
  });
  assert.deepEqual(splitFestiveBrandName("Paliz Real Estate"), {
    prefix: "پنل املاک",
    highlight: "پالیز",
  });
});

test("MOBILE_NAV_SNOW_LAYERS defines compact closed snow ledges for MobileBottomNav", () => {
  assert.equal(MOBILE_NAV_SNOW_LAYERS.length, 2);
  assert.deepEqual(
    MOBILE_NAV_SNOW_LAYERS.map((layer) => layer.depth),
    ["back", "front"],
  );
  for (const layer of MOBILE_NAV_SNOW_LAYERS) {
    assert.ok(layer.path.startsWith("M 0 "));
    assert.ok(layer.path.endsWith("L 900 16 L 0 16 Z"));
  }
});

test("resolveChristmasSidebarHeaderSrc selects light/dark and palette-matched header", () => {
  assert.equal(
    resolveChristmasSidebarHeaderSrc({ isDark: true, palette: null }),
    "/Images/christmas-sidebar-header-v7.webp",
  );
  assert.equal(
    resolveChristmasSidebarHeaderSrc({ isDark: true, palette: "navy" }),
    "/Images/christmas-sidebar-header-v7.webp",
  );
  assert.equal(
    resolveChristmasSidebarHeaderSrc({ isDark: false, palette: null }),
    "/Images/christmas-sidebar-header-burgundy.webp",
  );
  assert.equal(
    resolveChristmasSidebarHeaderSrc({ isDark: false, palette: "burgundy" }),
    "/Images/christmas-sidebar-header-burgundy.webp",
  );
  assert.equal(
    resolveChristmasSidebarHeaderSrc({ isDark: false, palette: "navy" }),
    "/Images/christmas-sidebar-header-navy.webp",
  );
});
