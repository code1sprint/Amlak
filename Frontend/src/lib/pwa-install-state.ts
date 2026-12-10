export interface PwaInstallDecisionInput {
  isUserEligible: boolean;
  isStandalone: boolean;
  isDismissed: boolean;
  isMarkedInstalled: boolean;
  hasNativePrompt: boolean;
  isForcedByUrl: boolean;
  visitCount: number;
  threshold: number;
}

export type PwaGuideKind = "ios" | "desktop";

export interface PwaUiSnapshot {
  canShow: boolean;
  activeGuide: PwaGuideKind | null;
}

export interface NativeInstallPromptLike {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Manual install action in the UI is available whenever not running standalone. */
export function canTriggerManualInstall(isStandalone: boolean): boolean {
  return !isStandalone;
}

/**
 * Determine whether the floating auto-install banner should be shown.
 * A fresh native `beforeinstallprompt` overrides any stale `installed` flag
 * left behind in localStorage after an uninstall.
 */
export function shouldShowAutoInstallBanner(
  input: PwaInstallDecisionInput,
): boolean {
  if (!input.isUserEligible || input.isStandalone) {
    return false;
  }

  const effectiveInstalled =
    input.isMarkedInstalled && !input.hasNativePrompt && !input.isForcedByUrl;
  const effectiveDismissed = !input.isForcedByUrl && input.isDismissed;

  return (
    !effectiveInstalled &&
    !effectiveDismissed &&
    input.visitCount >= input.threshold
  );
}

/** Shared external store for banner visibility and guide modal state. */
export function createPwaUiStore() {
  let snapshot: PwaUiSnapshot = { canShow: false, activeGuide: null };
  const listeners = new Set<() => void>();

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    getSnapshot(): PwaUiSnapshot {
      return snapshot;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setCanShow(canShow: boolean) {
      if (snapshot.canShow === canShow) return;
      snapshot = { ...snapshot, canShow };
      emit();
    },
    openGuide(guide: PwaGuideKind) {
      if (snapshot.activeGuide === guide) return;
      snapshot = { ...snapshot, activeGuide: guide };
      emit();
    },
    closeGuides() {
      if (snapshot.activeGuide === null) return;
      snapshot = { ...snapshot, activeGuide: null };
      emit();
    },
  };
}

/**
 * Consume and invoke a native `beforeinstallprompt` safely.
 * Clears the stored prompt before awaiting so double-clicks cannot re-enter,
 * and falls back to the manual guide modal if `prompt()` rejects.
 */
export async function executeNativeInstallPrompt(
  promptEvent: NativeInstallPromptLike,
  callbacks: {
    onConsume: () => void;
    onAccepted: () => void;
    onFallbackToGuide: () => void;
  },
): Promise<"accepted" | "dismissed" | "fallback"> {
  callbacks.onConsume();
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") {
      callbacks.onAccepted();
      return "accepted";
    }
    return "dismissed";
  } catch {
    callbacks.onFallbackToGuide();
    return "fallback";
  }
}
