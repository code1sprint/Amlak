/**
 * AMLAK CRM — Activity Form Schema (Zod)
 * --------------------------------------
 * Single source of truth for activity create/edit validation. Shared between
 * the activity form (React Hook Form via zodResolver) and any programmatic
 * validation. The inferred values map cleanly onto the activity store inputs.
 */

import { z } from "zod";

import { ActivityStatus, ActivityType } from "@/types";

/* ----------------------------------------------------------------------------
 * Enum tuples (kept in sync with the domain enums in @/types)
 * -------------------------------------------------------------------------- */

export const ACTIVITY_TYPE_VALUES = Object.values(ActivityType);
export const ACTIVITY_STATUS_VALUES = Object.values(ActivityStatus);

/** Activity types that trigger the appointment SMS flow. */
export const SMS_ACTIVITY_TYPES: readonly ActivityType[] = [
  ActivityType.CALL,
  ActivityType.MEETING,
  ActivityType.VISIT,
];

export function isSmsActivityType(type: ActivityType): boolean {
  return SMS_ACTIVITY_TYPES.includes(type);
}

/* ----------------------------------------------------------------------------
 * Schema
 * -------------------------------------------------------------------------- */

function truncateToMinute(d: Date): Date {
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    d.getHours(),
    d.getMinutes(),
    0,
    0,
  );
}

export const activitySchema = z
  .object({
    type: z.enum(ACTIVITY_TYPE_VALUES),
    title: z
      .string({ message: "عنوان الزامی است" })
      .trim()
      .min(2, "عنوان باید حداقل ۲ کاراکتر باشد"),
    description: z.string().trim().optional().or(z.literal("")),
    customerId: z
      .string({ message: "انتخاب مشتری الزامی است" })
      .trim()
      .min(1, "انتخاب مشتری الزامی است"),
    /** Optional linked second party customer (e.g. seller/landlord in joint meetings). */
    secondaryCustomerId: z.string().trim().optional().or(z.literal("")),
    /** Optional role of the second party: BUYER | SELLER | TENANT | LANDLORD | OTHER */
    secondPartyRole: z.string().trim().optional().or(z.literal("")),
    /** Optional linked lead (demand intent). Empty = none. */
    leadId: z.string().trim().optional().or(z.literal("")),
    /** Optional linked property file. Empty = none. */
    propertyId: z.string().trim().optional().or(z.literal("")),
    /** Optional linked deal. Empty = none. */
    dealId: z.string().trim().optional().or(z.literal("")),
    consultantId: z.string().trim().optional().or(z.literal("")),
    /** datetime-local input value, e.g. "2026-07-05T16:00". */
    scheduledAt: z
      .string({ message: "تاریخ زمان‌بندی الزامی است" })
      .trim()
      .min(1, "تاریخ زمان‌بندی الزامی است")
      .refine((value) => {
        const date = new Date(value);
        return !Number.isNaN(date.getTime());
      }, "تاریخ و ساعت معتبر وارد کنید"),
    status: z.enum(ACTIVITY_STATUS_VALUES),
    /** حضور حتمی مدیر ارشد — blocks SA calendar + SA SMS. */
    requireSuperAdmin: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.secondaryCustomerId && data.secondaryCustomerId.trim() === data.customerId.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["secondaryCustomerId"],
        message: "طرف اول و طرف دوم نمی‌توانند یکسان باشند",
      });
    }
    // Past times are fine for completed / cancelled records being edited.
    if (
      data.status === ActivityStatus.COMPLETED ||
      data.status === ActivityStatus.CANCELLED
    ) {
      return;
    }
    const date = new Date(data.scheduledAt);
    if (Number.isNaN(date.getTime())) return;
    const now = truncateToMinute(new Date());
    if (truncateToMinute(date).getTime() < now.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scheduledAt"],
        message: "تاریخ و ساعت زمان‌بندی نمی‌تواند در گذشته باشد",
      });
    }
  });

export type ActivityFormValues = z.infer<typeof activitySchema>;

/** Fresh default values for the create form. */
export const activityDefaultValues: ActivityFormValues = {
  type: ActivityType.MEETING,
  title: "",
  description: "",
  customerId: "",
  secondaryCustomerId: "",
  secondPartyRole: "SELLER",
  leadId: "",
  propertyId: "",
  dealId: "",
  consultantId: "",
  scheduledAt: defaultLocalDateTime(),
  status: ActivityStatus.PENDING,
  requireSuperAdmin: false,
};

/**
 * Default scheduled datetime = now + 1 hour 30 minutes (local, minute precision).
 */
export function defaultLocalDateTime(base: Date = new Date()): string {
  const next = new Date(base.getTime() + 90 * 60 * 1000);
  next.setSeconds(0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(
    next.getDate(),
  )}T${pad(next.getHours())}:${pad(next.getMinutes())}`;
}

/**
 * Convert an ISO timestamp (stored on the entity) into a `datetime-local`
 * value so the edit form can populate the input.
 */
export function isoToLocalDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return defaultLocalDateTime();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Map a validated form payload onto the `CreateActivityInput` shape expected by
 * the activity store. Converts the `datetime-local` value to an ISO string and
 * resolves optional/nullable fields.
 */
export function formValuesToCreateInput(
  values: ActivityFormValues,
): import("@/types").CreateActivityInput {
  return {
    type: values.type,
    title: values.title,
    description: values.description ?? "",
    customerId: values.customerId,
    secondaryCustomerId: values.secondaryCustomerId?.trim() || undefined,
    secondPartyRole: values.secondPartyRole?.trim() || undefined,
    leadId: values.leadId?.trim() || "",
    propertyId: values.propertyId?.trim() || "",
    dealId: values.dealId?.trim() || "",
    consultantId: values.consultantId ?? "",
    scheduledAt: new Date(values.scheduledAt).toISOString(),
    status: values.status,
    requireSuperAdmin: Boolean(values.requireSuperAdmin),
    durationMin: values.requireSuperAdmin ? 60 : undefined,
    completedAt:
      values.status === ActivityStatus.COMPLETED
        ? new Date().toISOString()
        : null,
  };
}

/**
 * Convert an existing `Activity` entity into form-friendly values for edit
 * mode. Guarantees every field is present (never undefined).
 */
export function activityToFormValues(
  activity: import("@/types").Activity,
): ActivityFormValues {
  return {
    type: activity.type,
    title: activity.title,
    description: activity.description ?? "",
    customerId: activity.customerId,
    secondaryCustomerId: activity.secondaryCustomerId ?? "",
    secondPartyRole: activity.secondPartyRole ?? "SELLER",
    leadId: activity.leadId ?? "",
    propertyId: activity.propertyId ?? "",
    dealId: activity.dealId ?? "",
    consultantId: activity.consultantId ?? "",
    scheduledAt: isoToLocalDateTime(activity.scheduledAt),
    status: activity.status,
    requireSuperAdmin: Boolean(activity.requireSuperAdmin),
  };
}
