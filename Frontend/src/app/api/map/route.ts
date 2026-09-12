/**
 * AMLAK CRM — Map Tile Proxy
 * ---------------------------
 * Same-origin reverse proxy for OpenFreeMap basemap assets (style JSON,
 * TileJSON, vector tiles, sprites, glyphs, Natural Earth rasters).
 *
 * WHY: In some networks (e.g. regional filtering) the browser cannot reach
 * `tiles.openfreemap.org` directly, so MapLibre renders a blank map even
 * though the server can fetch those resources fine. By routing every
 * OpenFreeMap request through this handler (`/api/map?u=<encoded url>`), the
 * browser fetches from the app origin, which sidesteps the client-side block.
 *
 * Security: only `tiles.openfreemap.org` is allowed, so this cannot be abused
 * as an open proxy.
 *
 * Wiring: MapLibre's `transformRequest` (see `useMap`) rewrites OpenFreeMap
 * URLs to `/?u=...` against this route.
 */

import { NextRequest } from "next/server";

/** Must be exactly `tiles.openfreemap.org`. */
const ALLOWED_HOST = /^tiles\.openfreemap\.org$/;

/** Always dynamic — never statically optimised. */
export const dynamic = "force-dynamic";
/** Run on Node so we get undici `fetch` with raw (compressed) passthrough. */
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const target = req.nextUrl.searchParams.get("u");
  if (!target) {
    return new Response("Missing `u` target URL", { status: 400 });
  }

  let url: URL;
  try {
    url = new URL(target);
  } catch {
    return new Response("Invalid target URL", { status: 400 });
  }

  // Hard allowlist — refuse anything that isn't the OpenFreeMap tiles host.
  if (!ALLOWED_HOST.test(url.hostname)) {
    return new Response("Target host not allowed", { status: 403 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      headers: { "User-Agent": "AMLAK-MapProxy/1.0" },
    });
  } catch {
    return new Response("Upstream fetch failed", { status: 502 });
  }

  // Node's `fetch` auto-decompresses the body, so we forward only headers that
  // are consistent with the decompressed bytes. In particular we must NOT
  // forward `content-encoding`/`content-length` (they describe the compressed
  // payload and would corrupt the response if reused).
  const headers = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  const etag = upstream.headers.get("etag");
  if (etag) headers.set("etag", etag);
  // Cache tiles/sprites/glyphs aggressively in the browser.
  headers.set("cache-control", "public, max-age=86400");

  return new Response(upstream.body, { status: upstream.status, headers });
}
