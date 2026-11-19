import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** Apex / www hosts that must not serve CRM surfaces. */
const PUBLIC_HOSTS = new Set(["amlakepaliz.ir", "www.amlakepaliz.ir"]);

/** Paths that belong on the CRM subdomain only. */
const CRM_PATH =
  /^\/(login|dashboard|properties|customers|deals|leads|users|settings|permissions|reports|activity-log|follow-ups|archive|trash|support|map|search|admin|notifications|assistant|chat|marketing|live-location)(\/|$)/;

/**
 * Keep marketing on the apex domain: CRM routes hit on amlakepaliz.ir
 * redirect to crm.amlakepaliz.ir. No-op when NEXT_PUBLIC_CRM_URL is unset
 * (local single-host dev).
 */
export function proxy(request: NextRequest) {
  const crmOrigin = process.env.NEXT_PUBLIC_CRM_URL?.replace(/\/$/, "") ?? "";
  if (!crmOrigin) {
    return NextResponse.next();
  }

  const hostHeader =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const hostname = hostHeader.split(":")[0]?.toLowerCase() ?? "";
  if (!PUBLIC_HOSTS.has(hostname)) {
    return NextResponse.next();
  }

  const { pathname, search } = request.nextUrl;
  if (!CRM_PATH.test(pathname)) {
    return NextResponse.next();
  }

  return NextResponse.redirect(new URL(`${pathname}${search}`, crmOrigin), 301);
}

export const config = {
  matcher: [
    "/login",
    "/login/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/properties",
    "/properties/:path*",
    "/customers",
    "/customers/:path*",
    "/deals",
    "/deals/:path*",
    "/leads",
    "/leads/:path*",
    "/users",
    "/users/:path*",
    "/settings",
    "/settings/:path*",
    "/permissions",
    "/permissions/:path*",
    "/reports",
    "/reports/:path*",
    "/activity-log",
    "/activity-log/:path*",
    "/follow-ups",
    "/follow-ups/:path*",
    "/archive",
    "/archive/:path*",
    "/trash",
    "/trash/:path*",
    "/support",
    "/support/:path*",
    "/map",
    "/map/:path*",
    "/search",
    "/search/:path*",
    "/admin",
    "/admin/:path*",
    "/notifications",
    "/notifications/:path*",
    "/assistant",
    "/assistant/:path*",
    "/chat",
    "/chat/:path*",
    "/marketing",
    "/marketing/:path*",
    "/live-location",
    "/live-location/:path*",
  ],
};
