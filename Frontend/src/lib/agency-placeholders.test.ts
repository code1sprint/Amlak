import assert from "node:assert/strict";
import test from "node:test";

import {
  resolveAgencyPlaceholders,
  resolveAgencyText,
} from "./agency-placeholders.ts";

test("resolveAgencyText replaces agencyName and agencyShortName", () => {
  const result = resolveAgencyText(
    "خوش آمدید به {{agencyName}} ({{agencyShortName}})",
    { name: "املاک البرز", shortName: "البرز" },
  );
  assert.equal(result, "خوش آمدید به املاک البرز (البرز)");
});

test("resolveAgencyText falls back shortName to name when empty", () => {
  const result = resolveAgencyText("درباره {{agencyShortName}}", {
    name: "املاک البرز",
    shortName: "",
  });
  assert.equal(result, "درباره املاک البرز");
});

test("resolveAgencyPlaceholders resolves nested objects and arrays without mutating input", () => {
  const input = {
    seo: {
      title: "{{agencyName}} | خرید و فروش",
      keywords: ["{{agencyName}}", "{{agencyShortName}}"],
    },
    count: 42,
    active: true,
  };
  const output = resolveAgencyPlaceholders(input, {
    name: "املاک البرز",
    shortName: "البرز",
  });

  assert.equal(output.seo.title, "املاک البرز | خرید و فروش");
  assert.deepEqual(output.seo.keywords, ["املاک البرز", "البرز"]);
  assert.equal(output.count, 42);
  assert.equal(output.active, true);
  // Original input must remain untouched
  assert.equal(input.seo.title, "{{agencyName}} | خرید و فروش");
});
