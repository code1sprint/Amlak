/**
 * AMLAK CRM — Customer Form Schema (Zod)
 * --------------------------------------
 * Single source of truth for customer create/edit validation.
 * The schema is shared between the form (React Hook Form via zodResolver),
 * the detail page and any programmatic validation.
 *
 * The inferred type is intentionally compatible with `CreateCustomerInput`
 * so a validated payload can be handed straight to the customer store.
 */

import { z } from "zod";

import {
  CustomerType,
  FollowUpStatus,
  PropertyType,
} from "@/types";

/* ----------------------------------------------------------------------------
 * Regex helpers (Iranian formats)
 * -------------------------------------------------------------------------- */

/** Iranian landline / phone: 11 digits starting with 0 (e.g. 02122001001). */
const PHONE_REGEX = /^0\d{10}$/;

/** Iranian mobile: 11 digits starting with 09 (e.g. 09121001001). */
const MOBILE_REGEX = /^09\d{9}$/;

/** Iranian national code: exactly 10 digits. */
const NATIONAL_CODE_REGEX = /^\d{10}$/;

/** Permissive-but-safe email check (avoids zod's stricter RFC edge cases). */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ----------------------------------------------------------------------------
 * Enum tuples (kept in sync with the domain enums in @/types)
 * -------------------------------------------------------------------------- */

export const CUSTOMER_TYPE_VALUES = Object.values(CustomerType);
export const PROPERTY_TYPE_VALUES = Object.values(PropertyType);
export const FOLLOW_UP_STATUS_VALUES = Object.values(FollowUpStatus);

/** A string that may be empty OR match the supplied regex. */
function optionalString(regex: RegExp, message: string) {
  return z
    .string()
    .trim()
    .refine((value) => value === "" || regex.test(value), message);
}

/* ----------------------------------------------------------------------------
 * Schema
 * -------------------------------------------------------------------------- */

export const customerSchema = z.object({
  name: z
    .string({ message: "Name is required" })
    .trim()
    .min(2, "Name must be at least 2 characters"),
  phone: z
    .string({ message: "Phone is required" })
    .trim()
    .min(1, "Phone is required")
    .regex(PHONE_REGEX, "Enter a valid phone (11 digits starting with 0)"),
  mobile: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || MOBILE_REGEX.test(value),
      "Enter a valid mobile (11 digits starting with 09)",
    ),
  email: optionalString(
    EMAIL_REGEX,
    "Enter a valid email address",
  ),
  nationalCode: optionalString(
    NATIONAL_CODE_REGEX,
    "National code must be exactly 10 digits",
  ),
  customerType: z.enum(CUSTOMER_TYPE_VALUES),
  budget: z.coerce.number().min(0, "Budget cannot be negative"),
  propertyType: z.enum(PROPERTY_TYPE_VALUES),
  preferredArea: z.string().trim(),
  notes: z.string().trim(),
  followUpStatus: z.enum(FOLLOW_UP_STATUS_VALUES),
  assignedConsultantId: z
    .string({ message: "Assigned consultant is required" })
    .trim()
    .min(1, "Assigned consultant is required"),
  tags: z.array(z.string()).default([]),
});

export type CustomerFormValues = z.infer<typeof customerSchema>;

/** Fresh default values for the create form. */
export const customerDefaultValues: CustomerFormValues = {
  name: "",
  phone: "",
  mobile: "",
  email: "",
  nationalCode: "",
  customerType: CustomerType.BUYER,
  budget: 0,
  propertyType: PropertyType.APARTMENT,
  preferredArea: "",
  notes: "",
  followUpStatus: FollowUpStatus.NEW,
  assignedConsultantId: "",
  tags: [],
};

/**
 * Convert a `Customer` entity into form-friendly values for edit mode.
 * Guarantees every field is present (never undefined).
 */
export function customerToFormValues(
  customer: Partial<
    Omit<
      import("@/types").Customer,
      "id" | "createdAt" | "updatedAt"
    >
  >,
): CustomerFormValues {
  return {
    name: customer.name ?? "",
    phone: customer.phone ?? "",
    mobile: customer.mobile ?? "",
    email: customer.email ?? "",
    nationalCode: customer.nationalCode ?? "",
    customerType: customer.customerType ?? CustomerType.BUYER,
    budget: customer.budget ?? 0,
    propertyType: customer.propertyType ?? PropertyType.APARTMENT,
    preferredArea: customer.preferredArea ?? "",
    notes: customer.notes ?? "",
    followUpStatus: customer.followUpStatus ?? FollowUpStatus.NEW,
    assignedConsultantId: customer.assignedConsultantId ?? "",
    tags: customer.tags ?? [],
  };
}

/**
 * Cast a validated form payload to the `CreateCustomerInput` shape expected
 * by the customer store. Runtime-safe because the schema guarantees every
 * required field is present and correctly typed.
 */
export function formValuesToCreateInput(
  values: CustomerFormValues,
): import("@/types").CreateCustomerInput {
  return { ...values };
}
