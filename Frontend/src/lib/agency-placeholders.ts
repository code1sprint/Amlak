import type { AgencyProfile } from "@/types";

export const AGENCY_NAME_PLACEHOLDER = "{{agencyName}}";
export const AGENCY_SHORT_NAME_PLACEHOLDER = "{{agencyShortName}}";

type AgencyNamePair = Pick<AgencyProfile, "name" | "shortName">;

/**
 * Replaces {{agencyName}} and {{agencyShortName}} in a single string.
 * Falls back to `name` when `shortName` is blank.
 */
export function resolveAgencyText(
  text: string,
  agency: AgencyNamePair,
): string {
  if (!text || !text.includes("{{agency")) {
    return text;
  }
  const name = agency.name?.trim() || "املاک پالیز";
  const shortName = agency.shortName?.trim() || name;
  return text
    .replaceAll(AGENCY_NAME_PLACEHOLDER, name)
    .replaceAll(AGENCY_SHORT_NAME_PLACEHOLDER, shortName);
}

/**
 * Recursively resolves {{agencyName}} and {{agencyShortName}} inside objects
 * and arrays without mutating the input value.
 */
export function resolveAgencyPlaceholders<T>(
  value: T,
  agency: AgencyNamePair,
): T {
  if (typeof value === "string") {
    return resolveAgencyText(value, agency) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolveAgencyPlaceholders(item, agency)) as T;
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = resolveAgencyPlaceholders(v, agency);
    }
    return out as T;
  }
  return value;
}
