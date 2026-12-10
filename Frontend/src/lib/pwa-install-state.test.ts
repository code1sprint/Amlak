import test from "node:test";
import assert from "node:assert/strict";

import {
  canTriggerManualInstall,
  createPwaUiStore,
  executeNativeInstallPrompt,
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

test("createPwaUiStore buffers guide state across lazy mount and shares canShow", () => {
  const store = createPwaUiStore();
  // Triggered from UserMenu before InstallPrompt subscribes
  store.openGuide("ios");
  assert.equal(store.getSnapshot().activeGuide, "ios");

  let notified = 0;
  const unsubscribe = store.subscribe(() => {
    notified += 1;
  });
  store.setCanShow(true);
  assert.equal(store.getSnapshot().canShow, true);
  assert.equal(notified, 1);

  store.closeGuides();
  assert.equal(store.getSnapshot().activeGuide, null);
  unsubscribe();
});

test("executeNativeInstallPrompt consumes prompt immediately and falls back to guide on error", async () => {
  const events: string[] = [];
  const outcome = await executeNativeInstallPrompt(
    {
      prompt: async () => {
        events.push("prompt");
        throw new Error("InvalidStateError");
      },
      userChoice: Promise.resolve({ outcome: "dismissed" }),
    },
    {
      onConsume: () => events.push("consume"),
      onAccepted: () => events.push("accepted"),
      onFallbackToGuide: () => events.push("fallback"),
    },
  );
  assert.equal(outcome, "fallback");
  assert.deepEqual(events, ["consume", "prompt", "fallback"]);
});

test("executeNativeInstallPrompt marks accepted when user accepts native prompt", async () => {
  const events: string[] = [];
  const outcome = await executeNativeInstallPrompt(
    {
      prompt: async () => {
        events.push("prompt");
      },
      userChoice: Promise.resolve({ outcome: "accepted" }),
    },
    {
      onConsume: () => events.push("consume"),
      onAccepted: () => events.push("accepted"),
      onFallbackToGuide: () => events.push("fallback"),
    },
  );
  assert.equal(outcome, "accepted");
  assert.deepEqual(events, ["consume", "prompt", "accepted"]);
});
