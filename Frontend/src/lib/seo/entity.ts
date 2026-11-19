/**
 * Public entity constants for JSON-LD (@id, sameAs, knowsAbout).
 * Marketing host only — never CRM.
 */

import type { AgencyProfile } from "@/types";

import { PUBLIC_SITE_ORIGIN, absoluteUrl } from "@/lib/seo/metadata";

export const ORGANIZATION_ID = `${PUBLIC_SITE_ORIGIN}/#organization`;
export const WEBSITE_ID = `${PUBLIC_SITE_ORIGIN}/#website`;

/** Intent topics aligned with real agency services (no inventory claims). */
export const KNOWS_ABOUT = [
  "خرید ملک",
  "فروش ملک",
  "رهن و اجاره",
  "پیش‌فروش",
  "مشارکت در ساخت",
  "آپارتمان",
  "ویلا",
  "دفتر",
  "مغازه",
  "زمین",
] as const;

/** Collect non-empty public profile URLs for schema.org sameAs. */
export function agencySameAs(agency: Pick<
  AgencyProfile,
  "instagram" | "telegram" | "linkedin" | "website" | "whatsapp"
>): string[] {
  const urls: string[] = [];

  const pushHttp = (raw: string | undefined) => {
    const v = (raw || "").trim();
    if (!v) return;
    if (/^https?:\/\//i.test(v)) urls.push(v);
  };

  pushHttp(agency.instagram);
  pushHttp(agency.telegram);
  pushHttp(agency.linkedin);
  pushHttp(agency.website);

  const wa = (agency.whatsapp || "").trim();
  if (wa) {
    if (/^https?:\/\//i.test(wa)) {
      urls.push(wa);
    } else {
      const digits = wa.replace(/\D/g, "");
      if (digits.length >= 10) urls.push(`https://wa.me/${digits}`);
    }
  }

  return [...new Set(urls)];
}

export function agencyLogoUrl(agency: Pick<AgencyProfile, "logoLightUrl">): string {
  const path = (agency.logoLightUrl || "/images/light.png").trim() || "/images/light.png";
  return absoluteUrl(path.startsWith("/") ? path : `/${path}`);
}

export function agencyTelephone(agency: Pick<AgencyProfile, "phone" | "mobile">): string | undefined {
  const raw = (agency.phone || agency.mobile || "").trim();
  if (!raw) return undefined;
  return raw;
}

export function agencyEmail(
  agency: Pick<AgencyProfile, "email" | "supportEmail">,
): string | undefined {
  const raw = (agency.supportEmail || agency.email || "").trim();
  return raw || undefined;
}
