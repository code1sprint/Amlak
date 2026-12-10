"use client";

import * as React from "react";
import { useUserStore } from "@/store/user-store";
import {
  canTriggerManualInstall,
  shouldShowAutoInstallBanner,
} from "@/lib/pwa-install-state";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface PwaInstallStorageData {
  visitCount: number;
  lastVisitDate: string;
  dismissed: boolean;
  installed: boolean;
}

export const INSTALL_PROMPT_VISIT_THRESHOLD = 3;
export const PWA_STORAGE_KEY = "amlak_pwa_install_v1";
export const PWA_OPEN_GUIDE_EVENT = "pwa-open-guide";

function readStorage(): PwaInstallStorageData {
  if (typeof window === "undefined") {
    return { visitCount: 0, lastVisitDate: "", dismissed: false, installed: false };
  }
  try {
    const raw = localStorage.getItem(PWA_STORAGE_KEY);
    if (!raw) {
      return { visitCount: 0, lastVisitDate: "", dismissed: false, installed: false };
    }
    const parsed = JSON.parse(raw) as Partial<PwaInstallStorageData>;
    return {
      visitCount: typeof parsed.visitCount === "number" ? parsed.visitCount : 0,
      lastVisitDate: typeof parsed.lastVisitDate === "string" ? parsed.lastVisitDate : "",
      dismissed: Boolean(parsed.dismissed),
      installed: Boolean(parsed.installed),
    };
  } catch {
    return { visitCount: 0, lastVisitDate: "", dismissed: false, installed: false };
  }
}

function writeStorage(data: PwaInstallStorageData) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PWA_STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* storage quota / private browsing error tolerance */
  }
}

function subscribeToNoop() {
  return () => {};
}

function getIsIOSSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: boolean }).MSStream;
}

function subscribeToStandalone(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener?.("change", callback);
  return () => media.removeEventListener?.("change", callback);
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
    document.referrer.includes("android-app://")
  );
}

function subscribeToPrompt(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("pwa-prompt-available", callback);
  window.addEventListener("appinstalled", callback);
  return () => {
    window.removeEventListener("pwa-prompt-available", callback);
    window.removeEventListener("appinstalled", callback);
  };
}

function getPromptSnapshot(): BeforeInstallPromptEvent | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { __PWA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent }).__PWA_DEFERRED_PROMPT__ || null;
}

export function usePwaInstall(options?: { trackBanner?: boolean }) {
  const trackBanner = options?.trackBanner ?? true;
  const currentUser = useUserStore((s) => s.currentUser);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const [canShow, setCanShow] = React.useState(false);
  const [showIosGuide, setShowIosGuide] = React.useState(false);
  const [showDesktopGuide, setShowDesktopGuide] = React.useState(false);
  const trackedVisitRef = React.useRef(false);

  const isIOS = React.useSyncExternalStore(subscribeToNoop, getIsIOSSnapshot, () => false);
  const isStandalone = React.useSyncExternalStore(subscribeToStandalone, getStandaloneSnapshot, () => false);
  const deferredPrompt = React.useSyncExternalStore(subscribeToPrompt, getPromptSnapshot, () => null);

  React.useEffect(() => {
    if (typeof window === "undefined" || !trackBanner) return;

    // Listen for Chrome/Android beforeinstallprompt to update global store
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      (window as unknown as { __PWA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent }).__PWA_DEFERRED_PROMPT__ = e as BeforeInstallPromptEvent;
      const data = readStorage();
      if (data.installed) {
        data.installed = false;
        writeStorage(data);
      }
      window.dispatchEvent(new CustomEvent("pwa-prompt-available"));
    };

    const handleAppInstalled = () => {
      const data = readStorage();
      data.installed = true;
      writeStorage(data);
      (window as unknown as { __PWA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent | null }).__PWA_DEFERRED_PROMPT__ = null;
      window.dispatchEvent(new CustomEvent("pwa-prompt-available"));
      setCanShow(false);
    };

    const handleOpenGuide = (event: Event) => {
      const target = (event as CustomEvent<"ios" | "desktop">).detail;
      if (target === "ios") {
        setShowIosGuide(true);
      } else {
        setShowDesktopGuide(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener(PWA_OPEN_GUIDE_EVENT, handleOpenGuide);

    // Expose developer/tester triggers in window for easy testing
    (window as unknown as { showAmlakPwaInstall?: () => void }).showAmlakPwaInstall = () => setCanShow(true);
    (window as unknown as { resetAmlakPwaInstall?: () => void }).resetAmlakPwaInstall = () => {
      localStorage.removeItem(PWA_STORAGE_KEY);
      setCanShow(true);
    };

    // Evaluate display conditions asynchronously
    queueMicrotask(() => {
      const isDevOrLocal =
        process.env.NODE_ENV !== "production" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";
      const isForcedByUrl =
        window.location.search.includes("pwa_install") ||
        window.location.search.includes("test_pwa");

      // In development or when URL forces testing, allow on visit 1
      const threshold = isDevOrLocal || isForcedByUrl ? 1 : INSTALL_PROMPT_VISIT_THRESHOLD;
      const userEligible = Boolean(currentUser || isAuthenticated || isDevOrLocal || isForcedByUrl);

      if (userEligible) {
        const storage = readStorage();
        const today = new Date().toISOString().split("T")[0]!;

        // Clear stale installed flag if browser explicitly offered a fresh install prompt
        if (deferredPrompt && storage.installed) {
          storage.installed = false;
          writeStorage(storage);
        }

        // Count max 1 visit per day (unless force URL, once per mount)
        if (
          storage.lastVisitDate !== today ||
          (isForcedByUrl && !trackedVisitRef.current)
        ) {
          storage.visitCount += 1;
          storage.lastVisitDate = today;
          trackedVisitRef.current = true;
          writeStorage(storage);
        }

        setCanShow(
          shouldShowAutoInstallBanner({
            isUserEligible: userEligible,
            isStandalone,
            isDismissed: storage.dismissed,
            isMarkedInstalled: storage.installed,
            hasNativePrompt: Boolean(deferredPrompt),
            isForcedByUrl,
            visitCount: storage.visitCount,
            threshold,
          }),
        );
      } else {
        setCanShow(false);
      }
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener(PWA_OPEN_GUIDE_EVENT, handleOpenGuide);
    };
  }, [trackBanner, currentUser, isAuthenticated, isStandalone, deferredPrompt]);

  const dismiss = React.useCallback(() => {
    const data = readStorage();
    data.dismissed = true;
    writeStorage(data);
    setCanShow(false);
    setShowIosGuide(false);
    setShowDesktopGuide(false);
  }, []);

  const install = React.useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        const data = readStorage();
        data.installed = true;
        writeStorage(data);
        setCanShow(false);
      }
      (window as unknown as { __PWA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent | null }).__PWA_DEFERRED_PROMPT__ = null;
      window.dispatchEvent(new CustomEvent("pwa-prompt-available"));
    } else if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(PWA_OPEN_GUIDE_EVENT, {
          detail: isIOS ? "ios" : "desktop",
        }),
      );
    }
  }, [deferredPrompt, isIOS]);

  return {
    canShow,
    canInstallManually: canTriggerManualInstall(isStandalone),
    isStandalone,
    isIOS,
    showIosGuide,
    setShowIosGuide,
    showDesktopGuide,
    setShowDesktopGuide,
    install,
    dismiss,
    hasNativePrompt: Boolean(deferredPrompt),
  };
}
