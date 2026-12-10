import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jiti = createJiti(import.meta.url, {
  alias: {
    "@": path.resolve(__dirname, "../"),
  },
});

const { PermissionModule } = jiti("../types/index.ts") as typeof import("../types/index.ts");
const {
  resolveMobileNavSlots,
  resolveQuickCreateActions,
  shouldShowMobileBottomNav,
} = jiti("./mobile-nav-state.ts") as typeof import("./mobile-nav-state.ts");

test("keeps MobileBottomNav mounted behind drawers/modals and hides only on full-bleed or wizard routes", () => {
  assert.equal(
    shouldShowMobileBottomNav({
      pathname: "/properties",
      hasOpenModal: false,
      assistantOpen: false,
      chatDrawerOpen: false,
    }),
    true,
  );
  assert.equal(
    shouldShowMobileBottomNav({
      pathname: "/chat",
      hasOpenModal: false,
      assistantOpen: false,
      chatDrawerOpen: false,
    }),
    false,
  );
  assert.equal(
    shouldShowMobileBottomNav({
      pathname: "/assistant",
      hasOpenModal: false,
      assistantOpen: false,
      chatDrawerOpen: false,
    }),
    false,
  );
  assert.equal(
    shouldShowMobileBottomNav({
      pathname: "/properties/new",
      hasOpenModal: false,
      assistantOpen: false,
      chatDrawerOpen: false,
    }),
    false,
  );
  assert.equal(
    shouldShowMobileBottomNav({
      pathname: "/properties/123/edit",
      hasOpenModal: false,
      assistantOpen: false,
      chatDrawerOpen: false,
    }),
    false,
  );
  assert.equal(
    shouldShowMobileBottomNav({
      pathname: "/leads",
      hasOpenModal: true,
      assistantOpen: false,
      chatDrawerOpen: false,
    }),
    true,
  );
  assert.equal(
    shouldShowMobileBottomNav({
      pathname: "/leads",
      hasOpenModal: false,
      assistantOpen: true,
      chatDrawerOpen: false,
    }),
    true,
  );
  assert.equal(
    shouldShowMobileBottomNav({
      pathname: "/leads",
      hasOpenModal: false,
      assistantOpen: false,
      chatDrawerOpen: true,
    }),
    true,
  );
});

test("builds 2+2 mobile nav slots with deterministic fallback when a core module is restricted", () => {
  const allAllowed = resolveMobileNavSlots(() => true);
  assert.deepEqual(
    allAllowed.beforeFab.map((s) => s.href),
    ["/properties", "/follow-ups"],
  );
  assert.deepEqual(
    allAllowed.afterFab.map((s) => s.href),
    ["/leads", "/customers"],
  );

  const noLeads = resolveMobileNavSlots((m) => m !== PermissionModule.LEADS);
  assert.equal(noLeads.beforeFab.length, 2);
  assert.equal(noLeads.afterFab.length, 2);
  assert.equal(
    noLeads.afterFab.some((s) => s.href === "/leads"),
    false,
  );
  assert.equal(
    new Set([...noLeads.beforeFab, ...noLeads.afterFab].map((s) => s.href)).size,
    4,
  );
});

test("filters quick-create actions by create permission", () => {
  const onlyLead = resolveQuickCreateActions((m) => m === PermissionModule.LEADS);
  assert.deepEqual(
    onlyLead.map((a) => a.kind),
    ["lead"],
  );
  const none = resolveQuickCreateActions(() => false);
  assert.equal(none.length, 0);
});
