import test from "node:test";
import assert from "node:assert/strict";

import {
  canTriggerManualInstall,
  shouldShowAutoInstallBanner,
} from "./pwa-install-state.ts";

test("hides auto-banner and manual trigger when already standalone", () => {
  assert.equal(canTriggerManualInstall(true), false);
  assert.equal(
    shouldShowAutoInstallBanner({
      isUserEligible: true,
      isStandalone: true,
      isDismissed: false,
      isMarkedInstalled: false,
      hasNativePrompt: true,
      isForcedByUrl: true,
      visitCount: 5,
      threshold: 3,
    }),
    false,
  );
});

test("allows manual install whenever not standalone", () => {
  assert.equal(canTriggerManualInstall(false), true);
});

test("re-enables auto-banner when browser fires beforeinstallprompt despite stale installed flag", () => {
  assert.equal(
    shouldShowAutoInstallBanner({
      isUserEligible: true,
      isStandalone: false,
      isDismissed: false,
      isMarkedInstalled: true,
      hasNativePrompt: true,
      isForcedByUrl: false,
      visitCount: 3,
      threshold: 3,
    }),
    true,
  );
});

test("suppresses auto-banner when dismissed unless forced by URL", () => {
  assert.equal(
    shouldShowAutoInstallBanner({
      isUserEligible: true,
      isStandalone: false,
      isDismissed: true,
      isMarkedInstalled: false,
      hasNativePrompt: true,
      isForcedByUrl: false,
      visitCount: 4,
      threshold: 3,
    }),
    false,
  );
  assert.equal(
    shouldShowAutoInstallBanner({
      isUserEligible: true,
      isStandalone: false,
      isDismissed: true,
      isMarkedInstalled: false,
      hasNativePrompt: false,
      isForcedByUrl: true,
      visitCount: 1,
      threshold: 1,
    }),
    true,
  );
});
