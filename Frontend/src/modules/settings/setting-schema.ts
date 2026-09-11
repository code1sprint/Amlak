/**
 * AMLAK CRM — Setting Form Schema (Zod)
 * -------------------------------------
 * Single source of truth for setting create/edit validation. The inferred type
 * is intentionally compatible with `CreateSettingInput` so a validated payload
 * can be handed straight to the setting store.
 */

import { z } from "zod";

import { SettingCategory, SettingType } from "@/types";

/* ----------------------------------------------------------------------------
 * Enum tuples (kept in sync with the domain enums in @/types)
 * -------------------------------------------------------------------------- */

export const SETTING_CATEGORY_VALUES = Object.values(SettingCategory);
export const SETTING_TYPE_VALUES = Object.values(SettingType);

/* ----------------------------------------------------------------------------
 * Schema
 * -------------------------------------------------------------------------- */

export const settingSchema = z.object({
  key: z
    .string({ message: "Key is required" })
    .trim()
    .min(2, "کلید باید حداقل ۲ نویسه باشد")
    .regex(
      /^[a-z0-9_]+$/,
      "کلید فقط می‌تواند شامل حروف کوچک انگلیسی، اعداد و زیرخط باشد",
    ),
  label: z
    .string({ message: "Label is required" })
    .trim()
    .min(2, "برچسب باید حداقل ۲ نویسه باشد"),
  value: z.string().trim(),
  category: z.enum(SETTING_CATEGORY_VALUES),
  type: z.enum(SETTING_TYPE_VALUES),
  description: z.string().trim(),
  /** Comma-separated options string is split into an array on submit. */
  options: z.string().trim(),
  isActive: z.boolean(),
});

export type SettingFormValues = z.infer<typeof settingSchema>;

/** Fresh default values for the create form. */
export const settingDefaultValues: SettingFormValues = {
  key: "",
  label: "",
  value: "",
  category: SettingCategory.GENERAL,
  type: SettingType.TEXT,
  description: "",
  options: "",
  isActive: true,
};

/** A hex color regex (e.g. #480010 or #fff). */
const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * Convert a `Setting` entity into form-friendly values for edit mode.
 * Guarantees every field is present (never undefined).
 */
export function settingToFormValues(
  setting: Partial<
    Omit<import("@/types").Setting, "id" | "createdAt" | "updatedAt">
  >,
): SettingFormValues {
  return {
    key: setting.key ?? "",
    label: setting.label ?? "",
    value: setting.value ?? "",
    category: setting.category ?? SettingCategory.GENERAL,
    type: setting.type ?? SettingType.TEXT,
    description: setting.description ?? "",
    options: (setting.options ?? []).join(", "),
    isActive: setting.isActive ?? true,
  };
}

/**
 * Parse the comma-separated options string into a clean string array.
 */
function parseOptions(raw: string): string[] {
  return raw
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

/**
 * Cast a validated form payload to the `CreateSettingInput` shape expected by
 * the setting store. Options are only emitted for SELECT-type settings.
 */
export function formValuesToCreateInput(
  values: SettingFormValues,
): import("@/types").CreateSettingInput {
  const base: import("@/types").CreateSettingInput = {
    key: values.key,
    label: values.label,
    value: values.value,
    category: values.category,
    type: values.type,
    description: values.description || undefined,
    isActive: values.isActive,
  };

  if (values.type === SettingType.SELECT) {
    base.options = parseOptions(values.options);
  }

  return base;
}

/** Validate a value against its declared setting type. */
export function validateSettingValue(
  type: SettingType,
  value: string,
): string | null {
  if (value === "") return null;
  switch (type) {
    case SettingType.NUMBER: {
      return Number.isFinite(Number(value)) ? null : "مقدار باید یک عدد باشد";
    }
    case SettingType.COLOR: {
      return HEX_COLOR_REGEX.test(value)
        ? null
        : "رنگ باید با فرمت معتبر hex وارد شود (مانند #480010)";
    }
    default:
      return null;
  }
}
