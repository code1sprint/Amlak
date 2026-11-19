/**
 * Gate FAQ items before FAQPage JSON-LD — reject overclaims.
 */

export type FaqLike = { q: string; a: string };

/** FAQ answers that overclaim product/legal reality — never emit as FAQPage. */
const UNSAFE_FAQ_RE =
  /اپلیکیشن|اندروید|iOS|App Store|Google Play|هزاران|۲۴\s*\/\s*۷|24\s*\/\s*7|تمام املاک|تضمین|بازدید مجازی|چت\s*و\s*اپ/i;

export function isSafeFaqForSchema(item: FaqLike): boolean {
  const q = (item.q || "").trim();
  const a = (item.a || "").trim();
  if (!q || !a) return false;
  return !UNSAFE_FAQ_RE.test(`${q}\n${a}`);
}

export function filterSafeFaqItems(items: FaqLike[] | undefined | null): FaqLike[] {
  if (!items?.length) return [];
  return items.filter(isSafeFaqForSchema);
}
