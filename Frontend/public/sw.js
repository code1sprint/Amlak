/* ============================================================================
 * AMLAK PALIZ — Hybrid Service Worker (PWA Offline Caching + CRM Web Push)
 * ============================================================================
 * Note: Under no circumstance should the push / notificationclick handlers
 * be removed. They power the CRM push notification engine in web-push-client.ts.
 * ========================================================================== */

const CACHE_VERSION = "amlak-pwa-v1.6.0";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const OFFLINE_URL = "/offline";
const PRECACHE_ASSETS = [
  OFFLINE_URL,
  "/favicon.ico",
  "/apple-touch-icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

// -----------------------------------------------------------------------------
// 1. Lifecycle: Install & Activate
// -----------------------------------------------------------------------------

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Skip waiting message trigger (from update toast)
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// -----------------------------------------------------------------------------
// 2. Fetch Handling & Caching Strategies
// -----------------------------------------------------------------------------

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle GET requests and http/https protocols
  if (request.method !== "GET" || !url.protocol.startsWith("http")) {
    return;
  }

  // Next.js RSC payload requests & dynamic data must NEVER be served stale from cache
  const isRscRequest = url.searchParams.has("_rsc") || request.headers.get("RSC") === "1";

  // Strictly NetworkOnly: API endpoints, uploads, auth, websocket, health, and Next.js RSC
  const isNetworkOnly =
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/uploads/") ||
    url.pathname.startsWith("/health") ||
    url.pathname.includes("/socket") ||
    url.pathname.includes("/ws") ||
    url.origin !== self.location.origin ||
    isRscRequest;

  if (isNetworkOnly) {
    return; // Pass through to browser default network stack
  }

  // Strategy A: CacheFirst for fonts and static assets with hash/immutable
  const isStaticAsset =
    url.pathname.startsWith("/Fonts/") ||
    url.pathname.startsWith("/Images/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.endsWith(".ttf") ||
    url.pathname.endsWith(".webp") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".ico") ||
    url.pathname.endsWith(".svg");

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;

        return fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const responseToCache = networkResponse.clone();
              caches.open(STATIC_CACHE).then((cache) => {
                cache.put(request, responseToCache);
              });
            }
            return networkResponse;
          })
          .catch(() => caches.match(request));
      }),
    );
    return;
  }

  // Strategy B: NetworkFirst for navigation pages (HTML)
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(RUNTIME_CACHE).then((cache) => {
              cache.put(request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(async () => {
          const cachedResponse = await caches.match(request);
          if (cachedResponse) return cachedResponse;
          const offlineFallback = await caches.match(OFFLINE_URL);
          return offlineFallback || new Response("آفلاین هستید", { status: 503 });
        }),
    );
    return;
  }

  // Default StaleWhileRevalidate for other local requests
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(RUNTIME_CACHE).then((cache) => {
              cache.put(request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    }),
  );
});

// -----------------------------------------------------------------------------
// 3. Staff CRM Web Push Notifications (CRITICAL: Preserved unmodified)
// -----------------------------------------------------------------------------

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "اعلان";
  const options = {
    body: data.body || "",
    data: { href: data.href || "/dashboard" },
    tag: data.tag || "amlak-crm",
    dir: "rtl",
    lang: "fa",
    renotify: true,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const href = (event.notification.data && event.notification.data.href) || "/dashboard";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.focus();
          if ("navigate" in client && href) {
            return client.navigate(href);
          }
          return undefined;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(href);
      }
      return undefined;
    }),
  );
});
