/**
 * Browser-facing CRM origin (no trailing slash).
 * Empty in local single-host dev — login stays same-origin.
 */
export function getCrmOrigin(): string {
  return process.env.NEXT_PUBLIC_CRM_URL?.replace(/\/$/, "") ?? "";
}

/** Build `/login` href; absolute when CRM host differs from the current origin. */
export function buildLoginHref(redirectPath?: string): string {
  const qs = redirectPath
    ? `?redirect=${encodeURIComponent(redirectPath)}`
    : "";
  const path = `/login${qs}`;
  const crm = getCrmOrigin();
  if (!crm) return path;
  if (typeof window !== "undefined" && window.location.origin === crm) {
    return path;
  }
  return `${crm}${path}`;
}

/**
 * Navigate to CRM login. Uses `location.replace` for cross-origin targets
 * because Next.js router only handles same-origin URLs.
 */
export function navigateToLogin(
  router: { replace: (href: string) => void },
  redirectPath?: string,
): void {
  const href = buildLoginHref(redirectPath);
  if (/^https?:\/\//i.test(href)) {
    window.location.replace(href);
    return;
  }
  router.replace(href);
}
