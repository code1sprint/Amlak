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
