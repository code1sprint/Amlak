/**
 * AMLAK CRM — Lead Form Schema (Zod)
 */

import { z } from "zod";

import { FollowUpStatus, LeadIntent, PropertyType } from "@/types";
import { isValidIranMobile, toLatinDigits } from "@/utils/phone";

/** Empty and thousand-grouped input ("1,500,000") become a number or undefined. */
export function parseOptionalAmount(value: unknown): number | undefined {
  if (value == null || value === "") return undefined;
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  const digits = toLatinDigits(String(value)).replace(/\D/g, "");
  if (!digits) return undefined;
  return Number(digits);
}

const optionalAmount = z.preprocess(
  (value) => parseOptionalAmount(value),
  z.number().min(0).optional(),
);

export const LEAD_INTENT_VALUES = Object.values(LeadIntent);
export const LEAD_STAGE_VALUES = Object.values(FollowUpStatus);
export const PROPERTY_TYPE_VALUES = Object.values(PropertyType) as [
  PropertyType,
  ...PropertyType[],
];

export interface PropertyTypeOption {
  value: PropertyType;
  label: string;
}

export interface PropertyTypeGroup {
  group: string;
  options: PropertyTypeOption[];
}

export const PROPERTY_TYPE_GROUPS: readonly PropertyTypeGroup[] = [
  {
    group: "مسکونی",
    options: [
      { value: PropertyType.APARTMENT, label: "آپارتمان" },
      { value: PropertyType.VILLA, label: "ویلایی" },
      { value: PropertyType.WHOLE_BUILDING, label: "یکجا / مجتمع کامل" },
    ],
  },
  {
    group: "تجاری، اداری و صنعتی",
    options: [
      { value: PropertyType.SHOP, label: "مغازه / تجاری" },
      { value: PropertyType.OFFICE, label: "دفتر کار / اداری" },
      { value: PropertyType.COMMERCIAL_RESIDENTIAL, label: "تجاری مسکونی" },
      { value: PropertyType.INDUSTRIAL, label: "صنعتی / سوله و انبار" },
    ],
  },
  {
    group: "زمین و ساخت‌وساز",
    options: [
      { value: PropertyType.LAND, label: "زمین" },
      { value: PropertyType.OLD_BUILDING, label: "کلنگی / قدیمی" },
    ],
  },
] as const;

export const PROPERTY_TYPE_SELECT_ITEMS: readonly PropertyTypeOption[] =
  PROPERTY_TYPE_GROUPS.flatMap((g) => g.options);

export function isPropertyTypeWithoutRooms(type?: PropertyType | string): boolean {
  return (
    type === PropertyType.LAND ||
    type === PropertyType.SHOP ||
    type === PropertyType.OLD_BUILDING ||
    type === PropertyType.INDUSTRIAL
  );
}

export function isPropertyTypeOffice(type?: PropertyType | string): boolean {
  return type === PropertyType.OFFICE;
}

export function isPropertyTypeLand(type?: PropertyType | string): boolean {
  return type === PropertyType.LAND || type === PropertyType.OLD_BUILDING;
}

export function isPropertyTypeShop(type?: PropertyType | string): boolean {
  return type === PropertyType.SHOP;
}

export const leadSchema = z.object({
  customerId: z.string().trim().min(1, "مشتری الزامی است"),
  intent: z.enum(LEAD_INTENT_VALUES),
  stage: z.enum(LEAD_STAGE_VALUES),
  source: z.string().trim().optional(),
  budgetMin: optionalAmount,
  budgetMax: optionalAmount,
  mortgageMax: optionalAmount,
  rentMax: optionalAmount,
  propertyType: z
    .enum(PROPERTY_TYPE_VALUES)
    .default(PropertyType.APARTMENT),
  propertyTypes: z.array(z.enum(PROPERTY_TYPE_VALUES)).default([]),
  preferredAreas: z.array(z.string()).default([]),
  areaMin: optionalAmount,
  areaMax: optionalAmount,
  roomsMin: optionalAmount,
  notes: z.string().trim(),
  assignedConsultantId: z.string().trim().min(1, "مشاور الزامی است"),
  /** Typed proof when the selected customer contact is restricted. Not sent otherwise. */
  ownerMobile: z.string().trim().default(""),
  /** Form-only. Mirrors the selected customer's contactRestricted flag. */
  contactRestricted: z.boolean().default(false),
}).superRefine((data, ctx) => {
  if (data.intent === LeadIntent.BUY) {
    if (data.budgetMin !== undefined && data.budgetMin < 10_000_000) {
      ctx.addIssue({
        code: "custom",
        message: "کف بودجه باید حداقل ۱۰,۰۰۰,۰۰۰ تومان باشد",
        path: ["budgetMin"],
      });
    }
    if (data.budgetMax !== undefined && data.budgetMax < 10_000_000) {
      ctx.addIssue({
        code: "custom",
        message: "سقف بودجه باید حداقل ۱۰,۰۰۰,۰۰۰ تومان باشد",
        path: ["budgetMax"],
      });
    }
    if (
      data.budgetMin !== undefined &&
      data.budgetMax !== undefined &&
      data.budgetMin > data.budgetMax
    ) {
      ctx.addIssue({
        code: "custom",
        message: "کف بودجه نمی‌تواند بیشتر از سقف بودجه باشد",
        path: ["budgetMin"],
      });
    }
  }

  if (
    data.areaMin !== undefined &&
    data.areaMax !== undefined &&
    data.areaMin > data.areaMax
  ) {
    ctx.addIssue({
      code: "custom",
      message: "حداقل متراژ نمی‌تواند بیشتر از حداکثر متراژ باشد",
      path: ["areaMin"],
    });
  }

  if (!data.contactRestricted) return;
  if (!data.ownerMobile?.trim()) {
    ctx.addIssue({
      code: "custom",
      message: "برای ثبت لید این مشتری باید شماره موبایل را خودتان وارد کنید",
      path: ["ownerMobile"],
    });
    return;
  }
  if (!isValidIranMobile(data.ownerMobile)) {
    ctx.addIssue({
      code: "custom",
      message: "شماره موبایل معتبر نیست (مثال: ۰۹۱۴۹۰۰۸۰۰۰)",
      path: ["ownerMobile"],
    });
  }
});

export type LeadFormValues = z.infer<typeof leadSchema>;

export const leadDefaultValues: LeadFormValues = {
  customerId: "",
  intent: LeadIntent.BUY,
  stage: FollowUpStatus.NEW,
  source: "",
  budgetMin: undefined,
  budgetMax: undefined,
  mortgageMax: undefined,
  rentMax: undefined,
  propertyType: PropertyType.APARTMENT,
  propertyTypes: [PropertyType.APARTMENT],
  preferredAreas: [],
  areaMin: undefined,
  areaMax: undefined,
  roomsMin: undefined,
  notes: "",
  assignedConsultantId: "",
  ownerMobile: "",
  contactRestricted: false,
};

export function formValuesToCreateLeadInput(
  values: LeadFormValues,
): import("@/types").CreateLeadInput {
  const selectedType =
    values.propertyType || values.propertyTypes?.[0] || PropertyType.APARTMENT;
  const noRooms = isPropertyTypeWithoutRooms(selectedType);

  const payload: import("@/types").CreateLeadInput = {
    customerId: values.customerId,
    intent: values.intent,
    stage: values.stage,
    source: values.source || undefined,
    budgetMin: values.budgetMin,
    budgetMax: values.budgetMax,
    mortgageMax: values.mortgageMax,
    rentMax: values.rentMax,
    propertyTypes: [selectedType],
    preferredAreas: values.preferredAreas.filter(Boolean),
    areaMin: values.areaMin,
    areaMax: values.areaMax,
    roomsMin: noRooms ? undefined : values.roomsMin,
    notes: values.notes,
    assignedConsultantId: values.assignedConsultantId,
    matchedPropertyIds: [],
    closedAt: null,
  };
  if (values.contactRestricted) {
    const mobile = values.ownerMobile?.trim();
    if (mobile) payload.ownerMobile = mobile;
  }
  return payload;
}

export function formValuesToUpdateLeadInput(
  values: LeadFormValues,
  _currentLead?: import("@/types").Lead,
): import("@/types").UpdateLeadInput {
  const clearFields: string[] = [];
  const selectedType =
    values.propertyType || values.propertyTypes?.[0] || PropertyType.APARTMENT;
  const noRooms = isPropertyTypeWithoutRooms(selectedType);

  const payload: import("@/types").UpdateLeadInput = {
    intent: values.intent,
    stage: values.stage,
    source: values.source || "",
    notes: values.notes,
    propertyTypes: [selectedType],
    preferredAreas: values.preferredAreas.filter(Boolean),
    assignedConsultantId: values.assignedConsultantId,
  };

  if (values.intent === LeadIntent.RENT) {
    clearFields.push("budgetMin", "budgetMax");
    if (values.mortgageMax !== undefined) {
      payload.mortgageMax = values.mortgageMax;
    } else {
      clearFields.push("mortgageMax");
    }
    if (values.rentMax !== undefined) {
      payload.rentMax = values.rentMax;
    } else {
      clearFields.push("rentMax");
    }
  } else {
    clearFields.push("mortgageMax", "rentMax");
    if (values.budgetMin !== undefined) {
      payload.budgetMin = values.budgetMin;
    } else {
      clearFields.push("budgetMin");
    }
    if (values.budgetMax !== undefined) {
      payload.budgetMax = values.budgetMax;
    } else {
      clearFields.push("budgetMax");
    }
  }

  if (values.areaMin !== undefined) {
    payload.areaMin = values.areaMin;
  } else {
    clearFields.push("areaMin");
  }

  if (values.areaMax !== undefined) {
    payload.areaMax = values.areaMax;
  } else {
    clearFields.push("areaMax");
  }

  if (noRooms) {
    clearFields.push("roomsMin");
  } else if (values.roomsMin !== undefined) {
    payload.roomsMin = values.roomsMin;
  } else {
    clearFields.push("roomsMin");
  }

  if (!values.source) {
    clearFields.push("source");
  }

  if (clearFields.length > 0) {
    payload.clearFields = clearFields;
  }

  return payload;
}

