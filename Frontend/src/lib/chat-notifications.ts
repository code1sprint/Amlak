"use client";

import { useChatStore } from "@/store/chat-store";
import { enableBrowserPush } from "@/lib/web-push-client";

export type NotificationPermissionState = "granted" | "denied" | "default" | "unsupported";

/**
 * Returns current browser notification permission status safely.
 */
export function getNotificationPermissionStatus(): NotificationPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission as NotificationPermissionState;
}

/**
 * Requests browser notification permission and hooks up Web Push if available.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return false;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      playMessageSound();
      void enableBrowserPush().catch(() => {});
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Synthesizes a gentle, professional messaging sound ping using Web Audio API.
 * Requires zero external audio files and works reliably across browsers.
 */
export function playMessageSound(): void {
  if (typeof window === "undefined") return;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    // Pleasant dual-tone chime: D5 (587.33Hz) jumping to A5 (880Hz)
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.08);

    // Smooth envelope attack and decay
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.start(now);
    osc.stop(now + 0.34);

    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 450);
  } catch {
    // Audio autoplay restrictions may apply until user gesture
  }
}

interface ChatNotificationOptions {
  title: string;
  body: string;
  conversationId: string;
  icon?: string;
}

/**
 * Displays an OS/browser desktop notification for incoming chat messages.
 */
export function showBrowserChatNotification({
  title,
  body,
  conversationId,
  icon = "/icons/icon-192.png",
}: ChatNotificationOptions): void {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return;
  }

  if (Notification.permission !== "granted") {
    return;
  }

  const navigateToChat = () => {
    try {
      window.focus();
      useChatStore.getState().setActiveConversationId(conversationId);
      if (window.location.pathname !== "/chat") {
        window.location.href = "/chat";
      }
    } catch {}
  };

  try {
    const notification = new Notification(title, {
      body,
      icon,
      badge: "/icons/icon-192.png",
      tag: `amlak-chat-${conversationId}`,
      dir: "rtl",
      lang: "fa",
    } as NotificationOptions);

    notification.onclick = () => {
      navigateToChat();
      notification.close();
    };
  } catch {
    // Some mobile environments require registration.showNotification
    if ("serviceWorker" in navigator && navigator.serviceWorker.ready) {
      void navigator.serviceWorker.ready.then((reg) => {
        void reg.showNotification(title, {
          body,
          icon,
          badge: "/icons/icon-192.png",
          tag: `amlak-chat-${conversationId}`,
          dir: "rtl",
          lang: "fa",
          data: { href: "/chat", conversationId },
        } as NotificationOptions);
      });
    }
  }
}
