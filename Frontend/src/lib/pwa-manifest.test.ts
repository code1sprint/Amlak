import test from "node:test";
import assert from "node:assert/strict";

import {
  buildPwaManifest,
  extractHostname,
  resolveRequestHostname,
} from "./pwa-manifest.ts";

test("extractHostname strips port and normalizes case", () => {
  assert.equal(extractHostname("CRM.AmlakEPaliz.ir:443"), "crm.amlakepaliz.ir");
  assert.equal(extractHostname("localhost:3000"), "localhost");
  assert.equal(extractHostname("amlakepaliz.ir, proxy.internal:80"), "amlakepaliz.ir");
  assert.equal(extractHostname(""), "");
});

test("resolveRequestHostname falls back to host when x-forwarded-host is empty", () => {
  assert.equal(resolveRequestHostname("", "amlakepaliz.ir:443"), "amlakepaliz.ir");
  assert.equal(resolveRequestHostname("   ", "www.amlakepaliz.ir"), "www.amlakepaliz.ir");
  assert.equal(resolveRequestHostname("crm.amlakepaliz.ir, proxy:80", "localhost"), "crm.amlakepaliz.ir");
  assert.equal(resolveRequestHostname(null, "localhost:3000"), "localhost");
});

test("returns CRM manifest on crm host with dashboard start_url and shortcuts", () => {
  const m = buildPwaManifest({
    hostname: "crm.amlakepaliz.ir",
    hasSeparateCrmOrigin: true,
  });
  assert.equal(m.start_url, "/dashboard");
  assert.equal(m.id, "/dashboard");
  assert.equal(m.orientation, "any");
  assert.equal(m.display, "standalone");
  assert.ok(Array.isArray(m.shortcuts) && m.shortcuts.length >= 3);
  assert.equal(m.shortcuts[0]?.url, "/properties/new");
});

test("returns CRM manifest on localhost when single-host dev", () => {
  const m = buildPwaManifest({
    hostname: "localhost",
    hasSeparateCrmOrigin: false,
  });
  assert.equal(m.start_url, "/dashboard");
  assert.equal(m.id, "/dashboard");
});

test("avoids cross-origin /dashboard start_url on public marketing host when CRM origin is separate", () => {
  const m = buildPwaManifest({
    hostname: "amlakepaliz.ir",
    hasSeparateCrmOrigin: true,
  });
  assert.equal(m.start_url, "/");
  assert.equal(m.id, "/");
  assert.equal(m.orientation, "any");
  assert.ok(Array.isArray(m.shortcuts) && m.shortcuts.some((s) => s.url === "/listings"));
});

test("buildPwaManifest uses custom agency name and shortName", () => {
  const pub = buildPwaManifest({
    hostname: "amlakepaliz.ir",
    hasSeparateCrmOrigin: true,
    agency: { name: "املاک البرز", shortName: "البرز" },
  });
  assert.equal(pub.short_name, "املاک البرز");
  assert.ok(pub.name?.includes("املاک البرز"));
  assert.ok(pub.shortcuts?.some((s) => s.name === "درباره البرز"));

  const crm = buildPwaManifest({
    hostname: "crm.alborz.ir",
    hasSeparateCrmOrigin: true,
    agency: { name: "املاک البرز", shortName: "البرز" },
  });
  assert.equal(crm.short_name, "البرز");
  assert.ok(crm.name?.includes("املاک البرز"));
  assert.ok(crm.description?.includes("البرز"));
});
