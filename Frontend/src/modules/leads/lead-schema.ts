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
export const PROPERTY_TYPE_VALUES = Object.values(PropertyType);

export const leadSchema = z.object({
  customerId: z.string().trim().min(1, "مشتری الزامی است"),
  intent: z.enum(LEAD_INTENT_VALUES),
  stage: z.enum(LEAD_STAGE_VALUES),
  source: z.string().trim().optional(),
  budgetMin: optionalAmount,
  budgetMax: optionalAmount,
  mortgageMax: optionalAmount,
  rentMax: optionalAmount,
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
  const payload: import("@/types").CreateLeadInput = {
    customerId: values.customerId,
    intent: values.intent,
    stage: values.stage,
    source: values.source || undefined,
    budgetMin: values.budgetMin,
    budgetMax: values.budgetMax,
    mortgageMax: values.mortgageMax,
    rentMax: values.rentMax,
    propertyTypes: values.propertyTypes,
    preferredAreas: values.preferredAreas.filter(Boolean),
    areaMin: values.areaMin,
    areaMax: values.areaMax,
    roomsMin: values.roomsMin,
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
