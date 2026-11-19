"use client";

/**
 * Shared agency contact helpers — tel:/mailto: + socials aligned with AgencyProfile.
 */

import {
  Camera,
  Globe,
  Headphones,
  MapPin,
  MessageCircle,
  Send,
  type LucideIcon,
} from "lucide-react";

import type { AgencyProfile } from "@/types";

export function agencyTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function agencyMailtoHref(email: string): string {
  return `mailto:${email.trim()}`;
}

export function agencyWhatsappHref(whatsapp: string): string {
  const raw = whatsapp.trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://wa.me/${raw.replace(/\D/g, "")}`;
}

export type AgencyContactRow = {
  key: string;
  label: string;
  icon: LucideIcon;
  href?: string;
};

/** Address / phone / email rows; empty fields omitted. */
export function buildAgencyContactRows(
  agency: Pick<
    AgencyProfile,
    "address" | "phone" | "email" | "supportEmail"
  >,
): AgencyContactRow[] {
  const rows: AgencyContactRow[] = [];
  if (agency.address?.trim()) {
    rows.push({
      key: "address",
      label: agency.address.trim(),
      icon: MapPin,
    });
  }
  if (agency.phone?.trim()) {
    rows.push({
      key: "phone",
      label: agency.phone.trim(),
      icon: Headphones,
      href: agencyTelHref(agency.phone),
    });
  }
  const email = (agency.supportEmail || agency.email || "").trim();
  if (email) {
    rows.push({
      key: "email",
      label: email,
      icon: Globe,
      href: agencyMailtoHref(email),
    });
  }
  return rows;
}

export type AgencySocialLink = {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
};

/** Public social links; empty sameAs sources omitted (incl. linkedin). */
export function buildAgencySocialLinks(
  agency: Pick<
    AgencyProfile,
    "instagram" | "whatsapp" | "telegram" | "linkedin" | "website"
  >,
): AgencySocialLink[] {
  const links: AgencySocialLink[] = [];
  if (agency.instagram?.trim()) {
    links.push({
      key: "instagram",
      label: "اینستاگرام",
      href: agency.instagram.trim(),
      icon: Camera,
    });
  }
  if (agency.whatsapp?.trim()) {
    links.push({
      key: "whatsapp",
      label: "واتساپ",
      href: agencyWhatsappHref(agency.whatsapp),
      icon: MessageCircle,
    });
  }
  if (agency.telegram?.trim()) {
    links.push({
      key: "telegram",
      label: "تلگرام",
      href: agency.telegram.trim(),
      icon: Send,
    });
  }
  if (agency.linkedin?.trim()) {
    links.push({
      key: "linkedin",
      label: "لینکدین",
      href: agency.linkedin.trim(),
      icon: Globe,
    });
  }
  if (agency.website?.trim()) {
    links.push({
      key: "website",
      label: "وب‌سایت",
      href: agency.website.trim(),
      icon: Globe,
    });
  }
  return links;
}
