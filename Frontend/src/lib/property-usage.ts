import {
  LAND_USE_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
  USAGE_TYPE_LABELS,
  isLand,
} from "@/constants";
import { toPersianDigits } from "@/lib/jalali";
import {
  UsageType,
  type LandUseType,
  type Property,
  type PropertyType,
  type PropertyUsageSection,
} from "@/types";

type UsageSource = Pick<Property, "usageType" | "usageTypes" | "usageSections"> &
  Partial<Pick<Property, "propertyType" | "landUseType">>;

function uniqueUsages(values: Array<UsageType | "" | undefined>): UsageType[] {
  const out: UsageType[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    if (!value || seen.has(value)) continue;
    seen.add(value);
    out.push(value);
  }
  return out;
}

export function resolveUsageTypes(property: UsageSource): UsageType[] {
  const fromList = uniqueUsages(property.usageTypes ?? []);
  if (fromList.length > 0) return fromList;
  if (property.usageType) return [property.usageType];
  return uniqueUsages((property.usageSections ?? []).map((section) => section.usage));
}

export function propertyHasUsage(property: UsageSource, usage: UsageType): boolean {
  if (property.usageType === usage) return true;
  if (property.usageTypes?.includes(usage)) return true;
  return (property.usageSections ?? []).some((section) => section.usage === usage);
}

/** Live summary for the wizard, e.g. «آپارتمان تجاری مسکونی». */
export function formatPropertyUsagePreview(
  propertyType: PropertyType | "" | undefined,
  usages: Array<UsageType | "" | undefined>,
): string {
  const typeLabel = propertyType ? PROPERTY_TYPE_LABELS[propertyType] : "";
  const usageLabels = uniqueUsages(usages)
    .filter((usage) => usage !== UsageType.MIXED)
    .map((usage) => USAGE_TYPE_LABELS[usage] ?? usage);
  return [typeLabel, ...usageLabels].filter(Boolean).join(" ");
}

export function formatUsageLabel(property: UsageSource): string {
  // Land listings show zoning (landUseType), not primary/secondary usage.
  if (isLand(property.propertyType) && property.landUseType) {
    return (
      LAND_USE_TYPE_LABELS[property.landUseType as LandUseType] ??
      property.landUseType
    );
  }
  const usages = resolveUsageTypes(property).filter((usage) => usage !== UsageType.MIXED);
  if (usages.length === 0) {
    return property.usageType === UsageType.MIXED ? USAGE_TYPE_LABELS[UsageType.MIXED] : "";
  }
  return usages.map((usage) => USAGE_TYPE_LABELS[usage] ?? usage).join(" + ");
}

export function additionalUsageTypesFromProperty(property: UsageSource): UsageType[] {
  const primary = property.usageType;
  return resolveUsageTypes(property).filter(
    (usage) => usage !== primary && usage !== UsageType.MIXED,
  );
}

export function parsePositiveAreaInput(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
  }
  return undefined;
}

export function computeUsageSectionsAreaSummary(
  sections: Array<{ area?: unknown }> | undefined,
  rawTotalArea: unknown,
): {
  sectionsSum: number;
  totalArea: number | undefined;
  hasMismatch: boolean;
} {
  const sum = (sections ?? []).reduce((acc, section) => {
    const parsed = parsePositiveAreaInput(section?.area);
    return parsed !== undefined ? acc + parsed : acc;
  }, 0);
  const sectionsSum = Math.round(sum * 100) / 100;
  const totalArea = parsePositiveAreaInput(rawTotalArea);
  const hasMismatch =
    sectionsSum > 0 &&
    totalArea !== undefined &&
    Math.abs(totalArea - sectionsSum) > 0.01;
  return { sectionsSum, totalArea, hasMismatch };
}

export function usageSectionsFromProperty(
  property: UsageSource,
): PropertyUsageSection[] {
  return (property.usageSections ?? []).map((section) => ({
    name: section.name ?? "",
    usage: section.usage ?? "",
    area: parsePositiveAreaInput(section.area),
  }));
}

export function formatUsageSectionDetail(section: PropertyUsageSection): string {
  const usageLabel = section.usage
    ? USAGE_TYPE_LABELS[section.usage] ?? section.usage
    : "";
  const area =
    typeof section.area === "number" && Number.isFinite(section.area) && section.area > 0
      ? `${toPersianDigits(section.area)} متر`
      : "";
  if (usageLabel && area) return `${usageLabel} — ${area}`;
  return usageLabel || area || "—";
}
