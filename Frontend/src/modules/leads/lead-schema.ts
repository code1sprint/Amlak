/**
 * AMLAK CRM — Lead Form Schema (Zod)
 */

import { z } from "zod";

import { FollowUpStatus, LeadIntent, PropertyType } from "@/types";

export const LEAD_INTENT_VALUES = Object.values(LeadIntent);
export const LEAD_STAGE_VALUES = Object.values(FollowUpStatus);
export const PROPERTY_TYPE_VALUES = Object.values(PropertyType);

export const leadSchema = z.object({
  customerId: z.string().trim().min(1, "مشتری الزامی است"),
  intent: z.enum(LEAD_INTENT_VALUES),
  stage: z.enum(LEAD_STAGE_VALUES),
  source: z.string().trim().optional(),
  budgetMin: z.coerce.number().min(0).optional(),
  budgetMax: z.coerce.number().min(0).optional(),
  mortgageMax: z.coerce.number().min(0).optional(),
  rentMax: z.coerce.number().min(0).optional(),
  propertyTypes: z.array(z.enum(PROPERTY_TYPE_VALUES)).default([]),
  preferredAreas: z.array(z.string()).default([]),
  areaMin: z.coerce.number().min(0).optional(),
  areaMax: z.coerce.number().min(0).optional(),
  roomsMin: z.coerce.number().min(0).optional(),
  notes: z.string().trim(),
  assignedConsultantId: z.string().trim().min(1, "مشاور الزامی است"),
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
};

export function formValuesToCreateLeadInput(
  values: LeadFormValues,
): import("@/types").CreateLeadInput {
  return {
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
}
