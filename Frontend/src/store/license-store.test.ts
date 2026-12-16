import test from "node:test";
import assert from "node:assert/strict";
import {
  hasLicenseFeature,
  isSubscriptionReadOnlyOrSuspended,
  getQuotaWarningLevel,
} from "../lib/license-helpers.ts";

test("hasLicenseFeature allows all when unconfigured", () => {
  assert.equal(
    hasLicenseFeature({ configured: false, plan: "enterprise", status: "active", features: [], limits: {}, creditsRemaining: {}, usage: { activeUsers: 0, smsSegmentsUsed: 0, chatbotMessagesUsed: 0 }, enterpriseCustomSmsActive: false }, "ai_chatbot"),
    true,
  );
});

test("hasLicenseFeature checks feature list when configured and blocks when suspended", () => {
  const pro = {
    configured: true,
    plan: "professional" as const,
    status: "active" as const,
    features: ["trash", "smart_matching"] as const,
    limits: {},
    creditsRemaining: {},
    usage: { activeUsers: 1, smsSegmentsUsed: 0, chatbotMessagesUsed: 0 },
    enterpriseCustomSmsActive: false,
  };
  assert.equal(hasLicenseFeature(pro, "smart_matching"), true);
  assert.equal(hasLicenseFeature(pro, "ai_chatbot"), false);

  const suspended = { ...pro, status: "suspended" as const };
  assert.equal(hasLicenseFeature(suspended, "smart_matching"), false);
});

test("isSubscriptionReadOnlyOrSuspended detects read_only, canceled, suspended", () => {
  assert.equal(isSubscriptionReadOnlyOrSuspended({ configured: true, status: "active" }), false);
  assert.equal(isSubscriptionReadOnlyOrSuspended({ configured: true, status: "past_due" }), false);
  assert.equal(isSubscriptionReadOnlyOrSuspended({ configured: true, status: "read_only" }), true);
  assert.equal(isSubscriptionReadOnlyOrSuspended({ configured: true, status: "canceled" }), true);
  assert.equal(isSubscriptionReadOnlyOrSuspended({ configured: true, status: "suspended" }), true);
  assert.equal(isSubscriptionReadOnlyOrSuspended({ configured: false, status: "read_only" }), false);
});

test("getQuotaWarningLevel returns none, warning at 80%, exceeded at 100%", () => {
  assert.equal(getQuotaWarningLevel(79, 100, 0), "none");
  assert.equal(getQuotaWarningLevel(80, 100, 0), "warning");
  assert.equal(getQuotaWarningLevel(99, 100, 0), "warning");
  assert.equal(getQuotaWarningLevel(100, 100, 0), "exceeded");
  assert.equal(getQuotaWarningLevel(100, 100, 50), "none"); // 100/150 = 66%
  assert.equal(getQuotaWarningLevel(120, 100, 50), "warning"); // 120/150 = 80%
  assert.equal(getQuotaWarningLevel(100, -1, 0), "none"); // unlimited
});
