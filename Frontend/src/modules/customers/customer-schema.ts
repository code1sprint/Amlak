/**
 * AMLAK CRM — Customer Form Schema (Zod)
 * --------------------------------------
 * Identity + multi-role validation. Demand fields (budget, area, …) live on Lead.
 */

import { z } from "zod";

import { CustomerRole } from "@/types";

const PHONE_REGEX = /^0\d{10}$/;
const MOBILE_REGEX = /^09\d{9}$/;
const NATIONAL_CODE_REGEX = /^\d{10}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const CUSTOMER_ROLE_VALUES = Object.values(CustomerRole);

function optionalString(regex: RegExp, message: string) {
  return z
    .string()
    .trim()
    .refine((value) => value === "" || regex.test(value), message);
}

export const customerSchema = z.object({
  name: z
    .string({ message: "نام الزامی است" })
    .trim()
    .min(2, "نام باید حداقل ۲ کاراکتر باشد"),
  phone: optionalString(
    PHONE_REGEX,
    "تلفن معتبر وارد کنید (۱۱ رقم، شروع با ۰)",
  ),
  mobile: z
    .string({ message: "موبایل الزامی است" })
    .trim()
    .regex(MOBILE_REGEX, "موبایل معتبر وارد کنید (۱۱ رقم، شروع با ۰۹)"),
  email: optionalString(EMAIL_REGEX, "ایمیل معتبر وارد کنید"),
  nationalCode: optionalString(
    NATIONAL_CODE_REGEX,
    "کد ملی باید دقیقاً ۱۰ رقم باشد",
  ),
  roles: z
    .array(z.enum(CUSTOMER_ROLE_VALUES))
    .min(1, "حداقل یک نقش انتخاب کنید"),
  notes: z.string().trim(),
  assignedConsultantId: z
    .string({ message: "مشاور مسئول الزامی است" })
    .trim()
    .min(1, "مشاور مسئول الزامی است"),
  tags: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
  marketingOptOut: z.boolean().default(false),
});

export type CustomerFormValues = z.infer<typeof customerSchema>;

export const customerDefaultValues: CustomerFormValues = {
  name: "",
  phone: "",
  mobile: "",
  email: "",
  nationalCode: "",
  roles: [CustomerRole.BUYER],
  notes: "",
  assignedConsultantId: "",
  tags: [],
  isActive: true,
  marketingOptOut: false,
};

export function customerToFormValues(
  customer: Partial<
    Omit<import("@/types").Customer, "id" | "createdAt" | "updatedAt">
  >,
): CustomerFormValues {
  return {
    name: customer.name ?? "",
    phone: customer.phone ?? "",
    mobile: customer.mobile ?? "",
    email: customer.email ?? "",
    nationalCode: customer.nationalCode ?? "",
    roles:
      customer.roles && customer.roles.length > 0
        ? customer.roles
        : [CustomerRole.BUYER],
    notes: customer.notes ?? "",
    assignedConsultantId: customer.assignedConsultantId ?? "",
    tags: customer.tags ?? [],
    isActive: customer.isActive ?? true,
    marketingOptOut: customer.marketingOptOut ?? false,
  };
}

export function formValuesToCreateInput(
  values: CustomerFormValues,
): import("@/types").CreateCustomerInput {
  return { ...values };
}
