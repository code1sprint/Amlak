/**
 * Landing-only privacy defaults — keep in sync with
 * Backend/internal/landing/public_listing.go
 */

import { PROPERTY_TYPE_LABELS } from "@/constants";
import type { LandingFeaturedListing, LandingFeaturedOverlay, Property } from "@/types";
import { DealType } from "@/types";

export function normalizeFeaturedListings(
  listings?: LandingFeaturedListing[] | null,
  propertyIds?: string[] | null,
): LandingFeaturedListing[] {
  const src: LandingFeaturedListing[] =
    listings && listings.length > 0
      ? listings
      : (propertyIds ?? []).map((id) => ({ propertyId: id, overlay: {} }));
  const seen = new Set<string>();
  const out: LandingFeaturedListing[] = [];
  for (const listing of src) {
    const id = (listing.propertyId ?? "").trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({
      publicId: listing.publicId?.trim() || undefined,
      propertyId: id,
      overlay: listing.overlay ?? {},
    });
  }
  return out;
}

export function trimOverlay(
  overlay?: LandingFeaturedOverlay | null,
): LandingFeaturedOverlay {
  if (!overlay) return {};
  const next: LandingFeaturedOverlay = {};
  const title = overlay.title?.trim();
  const place = overlay.place?.trim();
  const priceDisplay = overlay.priceDisplay?.trim();
  const subPrice = overlay.subPrice?.trim();
  const image = overlay.image?.trim();
  const consultantName = overlay.consultantName?.trim();
  if (title) next.title = title;
  if (place) next.place = place;
  if (priceDisplay) next.priceDisplay = priceDisplay;
  if (subPrice) next.subPrice = subPrice;
  if (image) next.image = image;
  if (consultantName) next.consultantName = consultantName;
  if (overlay.hideImages) next.hideImages = true;
  if (overlay.priceValue != null && overlay.priceValue >= 0) {
    next.priceValue = overlay.priceValue;
  }
  if (overlay.area != null && overlay.area >= 0) next.area = overlay.area;
  if (overlay.rooms != null && overlay.rooms >= 0) next.rooms = overlay.rooms;
  return next;
}

export function hasOverlay(overlay?: LandingFeaturedOverlay | null): boolean {
  if (!overlay) return false;
  return Boolean(
    overlay.title?.trim() ||
      overlay.place?.trim() ||
      overlay.priceDisplay?.trim() ||
      overlay.subPrice?.trim() ||
      overlay.image?.trim() ||
      overlay.consultantName?.trim() ||
      overlay.hideImages ||
      overlay.priceValue != null ||
      overlay.area != null ||
      overlay.rooms != null,
  );
}

export function defaultPublicPlace(p: Property): string {
  const parts = [p.district?.trim(), p.city?.trim()].filter(Boolean);
  if (parts.length) return parts.join("، ");
  if (p.province?.trim()) return p.province.trim();
  return "موقعیت اعلام‌نشده";
}

export function defaultPublicTitle(p: Property): string {
  const typ = PROPERTY_TYPE_LABELS[p.propertyType] ?? "ملک";
  const loc = p.district?.trim() || p.city?.trim();
  return loc ? `${typ} در ${loc}` : typ;
}

export function roundPublicArea(area: number): number {
  if (area <= 0) return 0;
  const n = Math.round(area / 10) * 10;
  return n < 10 ? 10 : n;
}

export function roundPublicPrice(value: number, dealType?: string): number {
  if (value <= 0) return 0;
  const isRent = dealType === DealType.RENT || dealType === "RENT";
  const step = isRent
    ? value >= 50_000_000
      ? 5_000_000
      : 1_000_000
    : value >= 1_000_000_000
      ? 500_000_000
      : 50_000_000;
  return Math.round(value / step) * step;
}

export function formatExactToman(value: number | undefined | null): string {
  if (!value) return "—";
  return `${new Intl.NumberFormat("fa-IR").format(value)} تومان`;
}

export function formatPublicTomanAmount(value: number): string {
  if (value <= 0) return "۰ تومان";
  const n = Math.round(value);
  const withSep = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return `${toPersianDigits(withSep)} تومان`;
}

function toPersianDigits(value: string): string {
  return value.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d);
}

export function defaultPublicPrice(p: Property): {
  price: string;
  subPrice: string;
  priceValue: number;
} {
  if (p.dealType === DealType.RENT) {
    const rent = roundPublicPrice(p.rent, DealType.RENT);
    const mort = roundPublicPrice(p.mortgage, DealType.RENT);
    if (rent > 0) {
      return {
        price: `حدود ${formatPublicTomanAmount(rent)} ماهانه`,
        subPrice: mort > 0 ? `رهن حدود ${formatPublicTomanAmount(mort)}` : "",
        priceValue: rent,
      };
    }
    return {
      price: "اجاره توافقی",
      subPrice: mort > 0 ? `رهن حدود ${formatPublicTomanAmount(mort)}` : "",
      priceValue: mort,
    };
  }
  const v = roundPublicPrice(p.price, p.dealType);
  if (v > 0) {
    return { price: `حدود ${formatPublicTomanAmount(v)}`, subPrice: "", priceValue: v };
  }
  return { price: "قیمت توافقی", subPrice: "", priceValue: 0 };
}

export function crmExactPlace(p: Property): string {
  return (
    p.fullAddress?.trim() ||
    [p.district, p.city].filter(Boolean).join("، ") ||
    p.address ||
    "—"
  );
}
