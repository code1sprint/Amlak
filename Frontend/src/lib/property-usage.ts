import { PROPERTY_TYPE_LABELS, USAGE_TYPE_LABELS } from "@/constants";
import {
  UsageType,
  type Property,
  type PropertyType,
  type PropertyUsageSection,
} from "@/types";

type UsageSource = Pick<Property, "usageType" | "usageTypes" | "usageSections">;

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
  const usages = resolveUsageTypes(property).filter((usage) => usage !== UsageType.MIXED);
  if (usages.length === 0) {
    return property.usageType === UsageType.MIXED ? USAGE_TYPE_LABELS[UsageType.MIXED] : "";
  }
  return usages.map((usage) => USAGE_TYPE_LABELS[usage] ?? usage).join(" + ");
}

export function isMixedUsage(property: UsageSource): boolean {
  const real = resolveUsageTypes(property).filter((usage) => usage !== UsageType.MIXED);
  return real.length > 1 || property.usageType === UsageType.MIXED;
}

export function additionalUsageTypesFromProperty(property: UsageSource): UsageType[] {
  const primary = property.usageType;
  return resolveUsageTypes(property).filter(
    (usage) => usage !== primary && usage !== UsageType.MIXED,
  );
}

export function usageSectionsFromProperty(
  property: UsageSource,
): PropertyUsageSection[] {
  return (property.usageSections ?? []).map((section) => ({
    name: section.name ?? "",
    usage: section.usage ?? "",
  }));
}
