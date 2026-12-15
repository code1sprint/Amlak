import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  AGENCY_COLOR_PRESETS,
  applyAgencyBrandTokens,
  resolveAgencyBrandTokens,
  toColorInputValue,
} from "./brand-color.ts";

function createMockRoot() {
  const properties = new Map<string, string>();
  const dataset: Record<string, string | undefined> = {};
  return {
    properties,
    dataset,
    element: {
      dataset,
      style: {
        setProperty(name: string, value: string) {
          properties.set(name, value);
        },
        removeProperty(name: string) {
          properties.delete(name);
          return "";
        },
      },
    } as unknown as HTMLElement,
  };
}

describe("AGENCY_COLOR_PRESETS", () => {
  it("defines burgundy and navy curated presets", () => {
    const ids = AGENCY_COLOR_PRESETS.map((p) => p.id);
    assert.deepEqual(ids, ["burgundy", "navy"]);
    assert.equal(AGENCY_COLOR_PRESETS[0].primaryHex, "#480010");
    assert.equal(AGENCY_COLOR_PRESETS[1].primaryHex, "#183354");
  });
});

describe("resolveAgencyBrandTokens", () => {
  it("keeps calibrated CSS defaults when color is unset or matches default #480010", () => {
    for (const input of [undefined, "", "   ", "#480010", " #480010 "]) {
      const tokens = resolveAgencyBrandTokens(input, "#480010");
      assert.equal(tokens.agencyPrimary, "#480010");
      assert.equal(tokens.palette, null);
      assert.equal(tokens.brandPrimaryLight, null);
      assert.equal(tokens.brandPrimaryDark, null);
    }
  });

  it("activates Classic Navy palette for #183354 regardless of case or whitespace", () => {
    for (const input of ["#183354", " #183354 ", "#183354".toUpperCase()]) {
      const tokens = resolveAgencyBrandTokens(input, "#480010");
      assert.equal(tokens.agencyPrimary, "#183354");
      assert.equal(tokens.palette, "navy");
      assert.equal(tokens.brandPrimaryLight, null);
      assert.equal(tokens.brandPrimaryDark, null);
    }
  });

  it("lifts low-luminance custom hex colors for dark theme readability", () => {
    const tokens = resolveAgencyBrandTokens("#1e3a8a", "#480010");
    assert.equal(tokens.agencyPrimary, "#1e3a8a");
    assert.equal(tokens.palette, null);
    assert.equal(tokens.brandPrimaryLight, "#1e3a8a");
    assert.equal(
      tokens.brandPrimaryDark,
      "color-mix(in oklab, #1e3a8a 45%, white)",
    );
  });

  it("lifts 3-digit dark hex colors for dark theme readability", () => {
    const tokens = resolveAgencyBrandTokens("#123", "#480010");
    assert.equal(tokens.palette, null);
    assert.equal(tokens.brandPrimaryLight, "#123");
    assert.equal(
      tokens.brandPrimaryDark,
      "color-mix(in oklab, #123 45%, white)",
    );
  });

  it("preserves already-bright custom colors in dark theme", () => {
    const tokens = resolveAgencyBrandTokens("#f59e0b", "#480010");
    assert.equal(tokens.agencyPrimary, "#f59e0b");
    assert.equal(tokens.palette, null);
    assert.equal(tokens.brandPrimaryLight, "#f59e0b");
    assert.equal(tokens.brandPrimaryDark, "#f59e0b");
  });
});

describe("applyAgencyBrandTokens", () => {
  it("sets data-palette=navy and clears inline primary overrides for #183354", () => {
    const mock = createMockRoot();
    mock.properties.set("--brand-primary", "#999");
    mock.properties.set("--primary", "#999");
    mock.properties.set("--agency-brand-primary", "#1e3a8a");
    mock.properties.set("--agency-brand-primary-dark", "#fff");

    applyAgencyBrandTokens("#183354", "#480010", mock.element);

    assert.equal(mock.dataset.palette, "navy");
    assert.equal(mock.properties.get("--agency-primary"), "#183354");
    assert.equal(mock.properties.has("--brand-primary"), false);
    assert.equal(mock.properties.has("--primary"), false);
    assert.equal(mock.properties.has("--agency-brand-primary"), false);
    assert.equal(mock.properties.has("--agency-brand-primary-dark"), false);
  });

  it("removes data-palette when switching back to default burgundy or a custom hex", () => {
    const mock = createMockRoot();
    applyAgencyBrandTokens("#183354", "#480010", mock.element);
    assert.equal(mock.dataset.palette, "navy");

    applyAgencyBrandTokens("#480010", "#480010", mock.element);
    assert.equal("palette" in mock.dataset, false);
    assert.equal(mock.properties.get("--agency-primary"), "#480010");

    applyAgencyBrandTokens("#183354", "#480010", mock.element);
    assert.equal(mock.dataset.palette, "navy");

    applyAgencyBrandTokens("#1e3a8a", "#480010", mock.element);
    assert.equal("palette" in mock.dataset, false);
    assert.equal(mock.properties.get("--agency-brand-primary"), "#1e3a8a");
    assert.equal(
      mock.properties.get("--agency-brand-primary-dark"),
      "color-mix(in oklab, #1e3a8a 45%, white)",
    );
  });
});

describe("toColorInputValue", () => {
  it("normalizes uppercase, whitespace, and 3-digit hexes for native color inputs", () => {
    assert.equal(toColorInputValue("#1E3A8A"), "#1e3a8a");
    assert.equal(toColorInputValue(" #183354 "), "#183354");
    assert.equal(toColorInputValue("#AbC"), "#aabbcc");
    assert.equal(toColorInputValue("#18"), "#480010");
  });
});

describe("Classic Navy dark-mode contrast regressions", () => {
  it("uses brand-hero-surface on login aside so inverted logo stays legible in dark navy", () => {
    const loginSource = fs.readFileSync(
      path.resolve(import.meta.dirname, "../app/login/page.tsx"),
      "utf8",
    );
    const cssSource = fs.readFileSync(
      path.resolve(import.meta.dirname, "../app/globals.css"),
      "utf8",
    );
    assert.match(loginSource, /brand-hero-surface/);
    assert.match(cssSource, /\.dark\s+\.brand-hero-surface/);
    assert.match(cssSource, /\.dark\[data-palette="navy"\]\s+\.brand-hero-surface/);
  });

  it("uses text-primary-foreground instead of hardcoded text-white on bg-primary in support mockup", () => {
    const mockupSource = fs.readFileSync(
      path.resolve(
        import.meta.dirname,
        "../modules/support/article-mockups.tsx",
      ),
      "utf8",
    );
    assert.equal(mockupSource.includes("bg-primary text-white"), false);
  });
});
