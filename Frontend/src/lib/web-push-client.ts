/**
 * Browser Web Push helpers for the staff CRM inbox.
 */

import * as notify from "@/services/notification-service";

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

export function canUseWebPush(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

async function registerNotificationWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!canUseWebPush()) return null;
  return navigator.serviceWorker.register("/sw.js");
}

export async function enableBrowserPush(): Promise<boolean> {
  if (!canUseWebPush()) return false;
  const vapid = await notify.getVapidPublicKey();
  if (!vapid.configured || !vapid.publicKey) return false;

  const perm = await Notification.requestPermission();
  if (perm !== "granted") return false;

  const reg = await registerNotificationWorker();
  if (!reg) return false;
  await navigator.serviceWorker.ready;

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapid.publicKey),
    });
  }
  const json = sub.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!json.endpoint || !p256dh || !auth) return false;

  await notify.subscribePush({
    endpoint: json.endpoint,
    keys: { p256dh, auth },
    userAgent: navigator.userAgent,
  });
  return true;
}

export async function disableBrowserPush(): Promise<void> {
  if (!canUseWebPush()) return;
  const reg = await navigator.serviceWorker.getRegistration("/sw.js");
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    try {
      await notify.unsubscribePush(sub.endpoint);
    } finally {
      await sub.unsubscribe();
    }
  }
}

export async function currentPushEnabled(): Promise<boolean> {
  if (!canUseWebPush() || Notification.permission !== "granted") return false;
  const reg = await navigator.serviceWorker.getRegistration("/sw.js");
  const sub = await reg?.pushManager.getSubscription();
  return Boolean(sub);
}
