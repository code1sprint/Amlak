"use client";

/**
 * Map Lucide icon name strings from CMS payloads to components.
 */

import {
  Building2,
  Briefcase,
  CalendarCheck,
  Compass,
  CreditCard,
  Crown,
  Eye,
  FileCheck2,
  FileSignature,
  Globe2,
  HandCoins,
  Handshake,
  Headphones,
  Home,
  KeyRound,
  LandPlot,
  MapPin,
  PieChart,
  Ruler,
  Scale,
  Search,
  ShieldCheck,
  Smartphone,
  Store,
  TrendingUp,
  UserCheck,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Building2,
  Briefcase,
  CalendarCheck,
  Compass,
  CreditCard,
  Crown,
  Eye,
  FileCheck2,
  FileSignature,
  Globe2,
  HandCoins,
  Handshake,
  Headphones,
  Home,
  KeyRound,
  LandPlot,
  MapPin,
  PieChart,
  Ruler,
  Scale,
  Search,
  ShieldCheck,
  Smartphone,
  Store,
  TrendingUp,
  UserCheck,
  Zap,
};

export function resolveLandingIcon(name: string | undefined): LucideIcon {
  if (!name) return Building2;
  return ICONS[name] ?? Building2;
}

/** Section heading title with optional accent highlight inside the full title. */
export function HighlightTitle({
  title,
  highlight,
  accent = "var(--brand-secondary)",
}: {
  title?: string;
  highlight?: string;
  accent?: string;
}) {
  const full = title?.trim() ?? "";
  const accentText = highlight?.trim() ?? "";

  const highlightSpan = accentText ? (
    <span
      className="text-gradient-accent"
      style={{ ["--accent" as string]: accent }}
    >
      {accentText}
    </span>
  ) : null;

  if (full && accentText) {
    const index = full.indexOf(accentText);
    if (index >= 0) {
      return (
        <>
          {full.slice(0, index)}
          {highlightSpan}
          {full.slice(index + accentText.length)}
        </>
      );
    }
  }

  return (
    <>
      {full ? (
        <>
          {full}
          {accentText ? " " : null}
        </>
      ) : null}
      {highlightSpan}
    </>
  );
}
