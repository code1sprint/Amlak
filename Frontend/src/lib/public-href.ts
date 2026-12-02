/**
 * Resolve marketing hrefs so crawlers get indexable routes
 * while home-page hash anchors can still smooth-scroll.
 */

type ResolvePublicHrefOpts = {
  /** When true, leave non-featured `#section` anchors as hashes. */
  onHome?: boolean;
  /**
   * Home nav only: keep `#featured` so the active-section pill still works.
   * CTA/footer should omit this and point at `/listings`.
   */
  keepFeaturedHash?: boolean;
};

/** Featured inventory lives on /listings — not only a home hash. */
export function resolvePublicMarketingHref(
  href: string,
  opts?: ResolvePublicHrefOpts,
): string {
  const raw = (href || "").trim();
  if (!raw) return "#";

  if (
    raw === "#featured" ||
    raw === "/#featured" ||
    raw === "/featured"
  ) {
    if (opts?.keepFeaturedHash && opts?.onHome) return "#featured";
    return "/listings";
  }

  if (raw.startsWith("#")) {
    if (opts?.onHome) return raw;
    return `/${raw}`;
  }

  return raw;
}
