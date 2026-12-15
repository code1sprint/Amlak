/**
 * AMLAK CRM — Property Visuals
 * ----------------------------
 * Shared helpers for rendering property-type-aware placeholder imagery.
 * Since mock data only carries a single image URL (or none), we provide a
 * deterministic gradient + icon fallback that looks intentional.
 */

import {
  Building2Icon,
  BuildingIcon,
  FactoryIcon,
  HomeIcon,
  LandPlotIcon,
  StoreIcon,
  type LucideIcon,
} from "lucide-react";

import { PropertyType } from "@/types";

/** Gradient class strings keyed by property type — brand-harmonized. */
const PROPERTY_GRADIENTS: Record<PropertyType, string> = {
  [PropertyType.APARTMENT]: "from-[var(--brand-primary)]/85 to-[var(--brand-secondary)]/85",
  [PropertyType.HOUSE]: "from-[var(--success)]/80 to-[var(--chart-emerald)]/80",
  [PropertyType.VILLA]: "from-[var(--warning)]/80 to-[var(--chart-amber)]/80",
  [PropertyType.OFFICE]: "from-[var(--chart-slate)]/80 to-[var(--foreground)]/70",
  [PropertyType.SHOP]: "from-[var(--chart-rose)]/80 to-[var(--brand-secondary)]/80",
  [PropertyType.LAND]: "from-[var(--chart-emerald)]/80 to-[var(--success)]/80",
  [PropertyType.OLD_BUILDING]: "from-[var(--chart-amber)]/80 to-[var(--destructive)]/70",
  [PropertyType.COMMERCIAL_RESIDENTIAL]: "from-[var(--chart-cyan)]/80 to-[var(--brand-primary)]/80",
  [PropertyType.WHOLE_BUILDING]: "from-[var(--brand-primary)]/80 to-[var(--chart-slate)]/80",
  [PropertyType.INDUSTRIAL]: "from-[var(--chart-slate)]/80 to-[var(--chart-amber)]/75",
};

/** Lucide icon per property type for placeholder overlays. */
const PROPERTY_ICONS: Record<PropertyType, LucideIcon> = {
  [PropertyType.APARTMENT]: Building2Icon,
  [PropertyType.HOUSE]: HomeIcon,
  [PropertyType.VILLA]: BuildingIcon,
  [PropertyType.OFFICE]: Building2Icon,
  [PropertyType.SHOP]: StoreIcon,
  [PropertyType.LAND]: LandPlotIcon,
  [PropertyType.OLD_BUILDING]: HomeIcon,
  [PropertyType.COMMERCIAL_RESIDENTIAL]: Building2Icon,
  [PropertyType.WHOLE_BUILDING]: BuildingIcon,
  [PropertyType.INDUSTRIAL]: FactoryIcon,
};

/** Deterministic gradient for a property (falls back to its type). */
export function propertyGradient(type: PropertyType): string {
  return PROPERTY_GRADIENTS[type] ?? PROPERTY_GRADIENTS[PropertyType.APARTMENT];
}

/** Deterministic icon for a property. */
export function propertyIcon(type: PropertyType): LucideIcon {
  return PROPERTY_ICONS[type] ?? PROPERTY_ICONS[PropertyType.APARTMENT];
}
