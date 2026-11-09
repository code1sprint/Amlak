/**
 * Public landing listing helpers — hrefs, similar cards, editorial copy.
 * Only sanitized featured-card fields; never CRM ids or exact addresses.
 */

import { toFa } from "@/components/landing/data/content";
import type { LandingFeaturedProperty } from "@/types";

export function landingListingPath(id: string): string {
  return `/listings/${encodeURIComponent(id)}`;
}

export function listingShareText(property: LandingFeaturedProperty): string {
  return [property.title, property.price, property.place]
    .filter(Boolean)
    .join(" · ");
}

export function listingEditorial(
  property: LandingFeaturedProperty,
  agencyName: string,
): string {
  const deal = property.status === "اجاره" ? "اجاره" : "خرید";
  const parts: string[] = [
    `این ${property.type} در ${property.place} برای ${deal} معرفی شده است.`,
  ];

  const specs: string[] = [];
  if (property.area > 0) specs.push(`متراژ حدود ${toFa(property.area)} متر`);
  if (property.rooms > 0) specs.push(`${toFa(property.rooms)} خواب`);
  if (specs.length) parts.push(`${specs.join(" و ")} دارد.`);

  const extras: string[] = [];
  if (property.parking) extras.push("پارکینگ");
  if (property.elevator) extras.push("آسانسور");
  if (property.warehouse) extras.push("انباری");
  if (property.hasGuard) extras.push("نگهبانی");
  const amenityHint = (property.amenities ?? []).filter(Boolean).slice(0, 4);
  const mentioned = [...extras, ...amenityHint];
  if (mentioned.length) {
    parts.push(`از امکانات اعلام‌شده می‌توان به ${mentioned.join("، ")} اشاره کرد.`);
  }

  if (property.consultantName) {
    parts.push(
      `برای بازدید حضوری و جزئیات دقیق، با مشاور مربوطه (${property.consultantName}) یا دفتر ${agencyName} هماهنگ کنید.`,
    );
  } else {
    parts.push(
      `برای بازدید حضوری و جزئیات دقیق، با مشاوران ${agencyName} هماهنگ کنید.`,
    );
  }
  return parts.join(" ");
}

export type ListingHighlight = {
  id: string;
  label: string;
  on: boolean;
};

export function listingHighlights(
  property: LandingFeaturedProperty,
): ListingHighlight[] {
  return [
    { id: "parking", label: "پارکینگ", on: Boolean(property.parking) },
    { id: "elevator", label: "آسانسور", on: Boolean(property.elevator) },
    { id: "warehouse", label: "انباری", on: Boolean(property.warehouse) },
    { id: "guard", label: "نگهبانی", on: Boolean(property.hasGuard) },
  ];
}

export function listingGallery(property: LandingFeaturedProperty): string[] {
  const images = (property.images ?? [])
    .map((src) => src.trim())
    .filter(Boolean);
  const cover = property.img?.trim();
  if (images.length) {
    if (cover && !images.includes(cover)) return [cover, ...images];
    return images;
  }
  return cover ? [cover] : [];
}

export function listingFacts(
  property: LandingFeaturedProperty,
): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  const add = (label: string, value?: string | number | null) => {
    if (value == null || value === "") return;
    rows.push({ label, value: String(value) });
  };

  add("کاربری", property.usage);
  add("سال ساخت", property.buildingAge);
  if (property.landArea) add("متراژ زمین", `${toFa(property.landArea)} متر`);
  add("نوع سازه", property.villaStructureType);
  add("موقعیت ملک", property.villaPosition);
  if (!property.villaStructureType && property.floor) add("طبقه", toFa(property.floor));
  if (!property.villaStructureType && property.buildingFloors) {
    add("تعداد طبقات", toFa(property.buildingFloors));
  }
  if (property.masterRooms) add("مستر", toFa(property.masterRooms));
  if (!property.villaPosition) add("جهت واحد", property.unitPosition);
  add("وضعیت ملک", property.propertyCondition);
  add("سبک معماری", property.architectureStyle);
  add("نما", property.facadeMaterial);
  add("کف‌پوش", property.flooringType);
  add("کابینت", property.cabinetType);
  add("نوع پارکینگ", property.parkingType);
  add("نوع آسانسور", property.elevatorType);
  add("تحویل", property.deliveryStatus);
  if (property.deedStatuses?.length) {
    add("سند", property.deedStatuses.join("، "));
  }
  add("مشاور مسئول", property.consultantName);

  const payments: string[] = [];
  if (property.paymentCash) payments.push("نقدی");
  if (property.paymentInstallment) payments.push("اقساطی");
  if (property.paymentBarter) payments.push("تهاتر");
  if (property.priceNegotiable) payments.push("قابل مذاکره");
  if (payments.length) add("شرایط معامله", payments.join("، "));

  return rows;
}

export function similarLandingProperties(
  items: LandingFeaturedProperty[],
  current: LandingFeaturedProperty,
  limit = 3,
): LandingFeaturedProperty[] {
  return items
    .filter((p) => p.id && p.id !== current.id)
    .map((p) => {
      let score = 0;
      if (p.type === current.type) score += 3;
      if (p.status === current.status) score += 2;
      if (p.city && p.city === current.city) score += 2;
      if (p.district && p.district === current.district) score += 3;
      if (p.dealType && p.dealType === current.dealType) score += 1;
      const areaDelta = Math.abs((p.area || 0) - (current.area || 0));
      if (areaDelta > 0 && areaDelta <= 40) score += 1;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score || a.p.title.localeCompare(b.p.title, "fa"))
    .slice(0, limit)
    .map((x) => x.p);
}
