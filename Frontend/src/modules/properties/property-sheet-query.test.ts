import assert from "node:assert/strict";
import { test } from "node:test";

import {
  SHEET_FILTER_SCOPE,
  buildSheetFilterHref,
  parseSheetFilterQuery,
} from "./property-sheet-query.ts";

test("parseSheetFilterQuery ignores urls without filter scope", () => {
  assert.equal(parseSheetFilterQuery(new URLSearchParams("city=تهران")), null);
});

test("buildSheetFilterHref round-trips current list filters", () => {
  const href = buildSheetFilterHref({
    search: "سعادت",
    sortBy: "createdAt",
    sortOrder: "desc",
    filters: {
      city: "تهران",
      district: "سعادت‌آباد",
      propertyType: "APARTMENT",
      status: "AVAILABLE",
      usageTypes: ["RESIDENTIAL"],
      minPrice: 1_000_000_000,
      parking: true,
      elevator: false,
    },
  });
  const url = new URL(href, "https://amlak.local");
  assert.equal(url.searchParams.get("scope"), SHEET_FILTER_SCOPE);
  const parsed = parseSheetFilterQuery(url.searchParams);
  assert.ok(parsed);
  assert.equal(parsed.search, "سعادت");
  assert.equal(parsed.sortBy, "createdAt");
  assert.equal(parsed.sortOrder, "desc");
  assert.deepEqual(parsed.filters, {
    city: "تهران",
    district: "سعادت‌آباد",
    propertyType: "APARTMENT",
    status: "AVAILABLE",
    usageTypes: ["RESIDENTIAL"],
    minPrice: 1_000_000_000,
    parking: true,
    elevator: false,
  });
});

test("empty filters still open a filter-scope catalog", () => {
  const href = buildSheetFilterHref({});
  const parsed = parseSheetFilterQuery(
    new URL(href, "https://amlak.local").searchParams,
  );
  assert.ok(parsed);
  assert.deepEqual(parsed.filters, {});
});
