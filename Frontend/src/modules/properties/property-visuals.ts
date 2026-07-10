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
  HomeIcon,
  LandPlotIcon,
  StoreIcon,
  type LucideIcon,
} from "lucide-react";

import { PropertyType } from "@/types";

/** Gradient class strings keyed by property type. */
export const PROPERTY_GRADIENTS: Record<PropertyType, string> = {
  [PropertyType.APARTMENT]: "from-blue-500/80 to-indigo-600/80",
  [PropertyType.HOUSE]: "from-emerald-500/80 to-teal-600/80",
  [PropertyType.VILLA]: "from-amber-500/80 to-orange-600/80",
  [PropertyType.OFFICE]: "from-slate-500/80 to-slate-700/80",
  [PropertyType.SHOP]: "from-fuchsia-500/80 to-pink-600/80",
  [PropertyType.LAND]: "from-lime-500/80 to-green-700/80",
};

/** Lucide icon per property type for placeholder overlays. */
export const PROPERTY_ICONS: Record<PropertyType, LucideIcon> = {
  [PropertyType.APARTMENT]: Building2Icon,
  [PropertyType.HOUSE]: HomeIcon,
  [PropertyType.VILLA]: BuildingIcon,
  [PropertyType.OFFICE]: Building2Icon,
  [PropertyType.SHOP]: StoreIcon,
  [PropertyType.LAND]: LandPlotIcon,
};

/** Deterministic gradient for a property (falls back to its type). */
export function propertyGradient(type: PropertyType): string {
  return PROPERTY_GRADIENTS[type] ?? PROPERTY_GRADIENTS[PropertyType.APARTMENT];
}

/** Deterministic icon for a property. */
export function propertyIcon(type: PropertyType): LucideIcon {
  return PROPERTY_ICONS[type] ?? PROPERTY_ICONS[PropertyType.APARTMENT];
}
