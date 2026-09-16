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

/* ----------------------------------------------------------------------------
 * Schema
 * -------------------------------------------------------------------------- */

export const activitySchema = z.object({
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
});

export type ActivityFormValues = z.infer<typeof activitySchema>;

/** Fresh default values for the create form. */
export const activityDefaultValues: ActivityFormValues = {
  type: ActivityType.CALL,
  title: "",
  description: "",
  customerId: "",
  consultantId: "",
  scheduledAt: defaultLocalDateTime(),
  status: ActivityStatus.PENDING,
};

/**
 * Build a `datetime-local`-compatible string for the current local time
 * (rounded up to the next hour) so the create form defaults to a sensible,
 * valid value.
 */
export function defaultLocalDateTime(base: Date = new Date()): string {
  const next = new Date(base.getTime() + 60 * 60 * 1000);
  next.setMinutes(0, 0, 0);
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
    consultantId: values.consultantId ?? "",
    scheduledAt: new Date(values.scheduledAt).toISOString(),
    status: values.status,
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
    consultantId: activity.consultantId ?? "",
    scheduledAt: isoToLocalDateTime(activity.scheduledAt),
    status: activity.status,
  };
}
