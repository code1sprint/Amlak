"use client";

/**
 * AMLAK CRM — Activity Form
 * -------------------------
 * Reusable create/edit form for follow-up activities. Built on React Hook
 * Form with a Zod resolver. Designed to be embedded inside a Dialog (the
 * follow-ups page) or used standalone. Switches to EDIT mode when an existing
 * activity is supplied.
 */

import * as React from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";

import { ACTIVITY_STATUS_LABELS, ACTIVITY_TYPE_LABELS } from "@/constants";
import {
  ActivityStatus,
  ActivityType,
  type Activity,
  type CreateActivityInput,
  type Customer,
  type User,
} from "@/types";
import { useActivityStore } from "@/store/activity-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  activityDefaultValues,
  activitySchema,
  activityToFormValues,
  formValuesToCreateInput,
  type ActivityFormValues,
} from "./activity-schema";
import { DateTimePicker } from "@/components/ui/date-picker";

export interface ActivityFormProps {
  /** Existing activity for EDIT mode. Omit for CREATE mode. */
  activity?: Pick<Activity, "id"> & Partial<CreateActivityInput>;
  /** Selectable customers for the customer dropdown. */
  customers?: Customer[];
  /** Selectable consultants for the consultant dropdown. */
  consultants?: User[];
  /** Optional preset customer id (used when adding from a day). */
  defaultCustomerId?: string;
  /** Optional preset scheduled date (used when adding from a calendar day). */
  defaultScheduledAt?: string;
  /** Fired with the created/updated activity on a successful submit. */
  onSuccess?: (activity: Activity) => void;
  /** Optional label override for the submit button. */
  submitLabel?: string;
  className?: string;
}

function Field({
  label,
  htmlFor,
  error,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-destructive">{error}</p>
      ) : null}
    </div>
  );
}

export function ActivityForm({
  activity,
  customers = [],
  consultants = [],
  defaultCustomerId,
  defaultScheduledAt,
  onSuccess,
  submitLabel,
  className,
}: ActivityFormProps) {
  const isEdit = Boolean(activity?.id);
  const createActivity = useActivityStore((s) => s.createActivity);
  const updateActivity = useActivityStore((s) => s.updateActivity);

  const resolver = zodResolver(activitySchema) as unknown as Resolver<ActivityFormValues>;

  const defaults = React.useMemo<ActivityFormValues>(() => {
    if (activity) return activityToFormValues(activity as Activity);
    return {
      ...activityDefaultValues,
      customerId: defaultCustomerId ?? activityDefaultValues.customerId,
      scheduledAt: defaultScheduledAt ?? activityDefaultValues.scheduledAt,
    };
  }, [activity, defaultCustomerId, defaultScheduledAt]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ActivityFormValues>({
    resolver,
    defaultValues: defaults,
    mode: "onTouched",
  });

  const scheduledAtValue = watch("scheduledAt");

  const onSubmit = async (values: ActivityFormValues) => {
    const payload = formValuesToCreateInput(values);
    try {
      if (isEdit && activity?.id) {
        const updated = await updateActivity(activity.id, payload);
        toast.success("فعالیت با موفقیت به‌روزرسانی شد");
        onSuccess?.(updated);
      } else {
        const created = await createActivity(payload);
        toast.success("فعالیت با موفقیت ایجاد شد");
        onSuccess?.(created);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "ذخیره فعالیت ناموفق بود",
      );
    }
  };

  // Bind shadcn Selects to RHF via watch + setValue (no Controller import needed).
  const typeValue = watch("type");
  const statusValue = watch("status");
  const customerValue = watch("customerId");
  const consultantValue = watch("consultantId");

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn("space-y-4", className)}
      noValidate
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="نوع" htmlFor="type" error={errors.type?.message} required>
          <Select
            value={typeValue}
            onValueChange={(v) => setValue("type", v as ActivityType, { shouldDirty: true, shouldValidate: true })}
            items={Object.values(ActivityType).map((t) => ({
              value: t,
              label: ACTIVITY_TYPE_LABELS[t],
            }))}
          >
            <SelectTrigger id="type" className="w-full" aria-label="نوع فعالیت">
              <SelectValue placeholder="انتخاب نوع" />
            </SelectTrigger>
            <SelectContent>
              {Object.values(ActivityType).map((t) => (
                <SelectItem key={t} value={t}>
                  {ACTIVITY_TYPE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="وضعیت" htmlFor="status" error={errors.status?.message} required>
          <Select
            value={statusValue}
            onValueChange={(v) => setValue("status", v as ActivityStatus, { shouldDirty: true, shouldValidate: true })}
            items={Object.values(ActivityStatus).map((s) => ({
              value: s,
              label: ACTIVITY_STATUS_LABELS[s],
            }))}
          >
            <SelectTrigger id="status" className="w-full" aria-label="وضعیت فعالیت">
              <SelectValue placeholder="انتخاب وضعیت" />
            </SelectTrigger>
            <SelectContent>
              {Object.values(ActivityStatus).map((s) => (
                <SelectItem key={s} value={s}>
                  {ACTIVITY_STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="عنوان" htmlFor="title" error={errors.title?.message} required>
        <Input
          id="title"
          placeholder="مثال: تماس برای بررسی آپارتمان سعادت‌آباد"
          {...register("title")}
        />
      </Field>

      <Field label="توضیحات" htmlFor="description" error={errors.description?.message}>
        <Textarea
          id="description"
          rows={3}
          placeholder="یادداشت‌های اختیاری درباره این فعالیت"
          {...register("description")}
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="مشتری" htmlFor="customerId" error={errors.customerId?.message} required>
          <Select
            value={customerValue}
            onValueChange={(v) => setValue("customerId", v ?? "", { shouldDirty: true, shouldValidate: true })}
            items={customers.map((c) => ({ value: c.id, label: c.name }))}
          >
            <SelectTrigger id="customerId" className="w-full" aria-label="مشتری">
              <SelectValue placeholder="انتخاب مشتری" />
            </SelectTrigger>
            <SelectContent>
              {customers.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="مشاور" htmlFor="consultantId" error={errors.consultantId?.message}>
          <Select
            value={consultantValue || undefined}
            onValueChange={(v) => setValue("consultantId", v ?? "", { shouldDirty: true })}
            items={consultants.map((u) => ({ value: u.id, label: u.name }))}
          >
            <SelectTrigger id="consultantId" className="w-full" aria-label="مشاور">
              <SelectValue placeholder="اختیاری" />
            </SelectTrigger>
            <SelectContent>
              {consultants.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field
        label="تاریخ و زمان زمان‌بندی"
        htmlFor="scheduledAt"
        error={errors.scheduledAt?.message}
        required
      >
        <DateTimePicker
          value={scheduledAtValue ? new Date(scheduledAtValue) : undefined}
          onChange={(date) =>
            setValue("scheduledAt", date.toISOString(), {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        />
      </Field>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2Icon className="size-4 animate-spin" />
              در حال ذخیره…
            </>
          ) : (
            submitLabel ?? (isEdit ? "به‌روزرسانی فعالیت" : "ایجاد فعالیت")
          )}
        </Button>
      </div>
    </form>
  );
}
