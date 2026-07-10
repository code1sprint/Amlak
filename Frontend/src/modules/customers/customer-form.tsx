"use client";

/**
 * AMLAK CRM — Customer Form
 * -------------------------
 * Single reusable form for creating and editing customers. Uses React Hook
 * Form with a Zod resolver for validation. Designed to be embedded both
 * inside a Dialog (list page) and standalone (detail page edit panel).
 *
 * Works in CREATE mode by default; pass an existing `customer` to switch to
 * EDIT mode.
 */

import * as React from "react";
import {
  Controller,
  type Control,
  type Resolver,
  useForm,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, PlusIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import {
  CUSTOMER_TYPE_LABELS,
  FOLLOW_UP_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  USER_ROLE_LABELS,
} from "@/constants";
import {
  CustomerType,
  FollowUpStatus,
  PropertyType,
  type CreateCustomerInput,
  type Customer,
  type User,
} from "@/types";
import { useCustomerStore } from "@/store/customer-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  CUSTOMER_TYPE_VALUES,
  FOLLOW_UP_STATUS_VALUES,
  PROPERTY_TYPE_VALUES,
  customerDefaultValues,
  customerSchema,
  customerToFormValues,
  formValuesToCreateInput,
  type CustomerFormValues,
} from "./customer-schema";

export interface CustomerFormProps {
  /** Existing customer for EDIT mode. Omit for CREATE mode. */
  customer?: Pick<Customer, "id"> & Partial<CreateCustomerInput>;
  /** Selectable consultants for the "assigned consultant" dropdown. */
  consultants?: User[];
  /** Fired with the created/updated customer on a successful submit. */
  onSuccess?: (customer: Customer) => void;
  /** Optional label override for the submit button. */
  submitLabel?: string;
  /** Disable the submit button while the parent is performing work. */
  loading?: boolean;
  className?: string;
}

/** Small helper rendering a label + field + inline error. */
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

/** Controlled base-ui Select bound to a value/onChange pair. */
function RHFSelect<T extends string>({
  value,
  onChange,
  placeholder,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
  options: { value: T; label: string }[];
  ariaLabel?: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)} items={options}>
      <SelectTrigger className="w-full" aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function CustomerForm({
  customer,
  consultants = [],
  onSuccess,
  submitLabel,
  loading = false,
  className,
}: CustomerFormProps) {
  const isEdit = Boolean(customer?.id);
  const createCustomer = useCustomerStore((s) => s.createCustomer);
  const updateCustomer = useCustomerStore((s) => s.updateCustomer);

  const resolver = zodResolver(
    customerSchema,
  ) as unknown as Resolver<CustomerFormValues>;

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues>({
    resolver,
    defaultValues: customer
      ? customerToFormValues(customer)
      : customerDefaultValues,
    mode: "onTouched",
  });

  // --- Tags chip handling ------------------------------------------------
  const tags = watch("tags");
  const [tagDraft, setTagDraft] = React.useState("");

  const addTag = () => {
    const trimmed = tagDraft.trim();
    if (!trimmed) return;
    if (tags.includes(trimmed)) {
      setTagDraft("");
      return;
    }
    setValue("tags", [...tags, trimmed], { shouldDirty: true });
    setTagDraft("");
  };

  const removeTag = (tag: string) => {
    setValue(
      "tags",
      tags.filter((t) => t !== tag),
      { shouldDirty: true },
    );
  };

  // --- Submit ------------------------------------------------------------
  const onSubmit = async (values: CustomerFormValues) => {
    const payload = formValuesToCreateInput(values);
    try {
      if (isEdit && customer?.id) {
        const updated = await updateCustomer(customer.id, payload);
        toast.success("مشتری با موفقیت به‌روزرسانی شد");
        onSuccess?.(updated);
      } else {
        const created = await createCustomer(payload);
        toast.success("مشتری با موفقیت ایجاد شد");
        onSuccess?.(created);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "ذخیره مشتری ناموفق بود",
      );
    }
  };

  const busy = loading || isSubmitting;

  const consultantOptions = consultants.map((u) => ({
    value: u.id,
    label: `${u.name} (${USER_ROLE_LABELS[u.role]})`,
  }));

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn("space-y-4", className)}
      noValidate
    >
      {/* Basic identity */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="نام و نام خانوادگی" htmlFor="name" required error={errors.name?.message}>
          <Input
            id="name"
            placeholder="نام و نام خانوادگی"
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
        </Field>
        <Field label="ایمیل" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            placeholder="name@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </Field>
        <Field
          label="تلفن ثابت"
          htmlFor="phone"
          required
          error={errors.phone?.message}
        >
          <Input
            id="phone"
            inputMode="numeric"
            placeholder="02122001001"
            aria-invalid={Boolean(errors.phone)}
            {...register("phone")}
          />
        </Field>
        <Field label="موبایل" htmlFor="mobile" error={errors.mobile?.message}>
          <Input
            id="mobile"
            inputMode="numeric"
            placeholder="09121001001"
            aria-invalid={Boolean(errors.mobile)}
            {...register("mobile")}
          />
        </Field>
        <Field
          label="کد ملی"
          htmlFor="nationalCode"
          error={errors.nationalCode?.message}
        >
          <Input
            id="nationalCode"
            inputMode="numeric"
            placeholder="0012345001"
            aria-invalid={Boolean(errors.nationalCode)}
            {...register("nationalCode")}
          />
        </Field>
        <Field label="بودجه" htmlFor="budget" error={errors.budget?.message}>
          <Input
            id="budget"
            type="number"
            min={0}
            step="any"
            placeholder="0"
            aria-invalid={Boolean(errors.budget)}
            {...register("budget")}
          />
        </Field>
      </div>

      {/* Classification */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="نوع مشتری"
          required
          error={errors.customerType?.message}
        >
          <Controller
            control={control}
            name="customerType"
            render={({ field }) => (
              <RHFSelect
                value={field.value}
                onChange={field.onChange}
                options={CUSTOMER_TYPE_VALUES.map((v) => ({
                  value: v as CustomerType,
                  label: CUSTOMER_TYPE_LABELS[v as CustomerType],
                }))}
              />
            )}
          />
        </Field>
        <Field
          label="نوع ملک"
          required
          error={errors.propertyType?.message}
        >
          <Controller
            control={control}
            name="propertyType"
            render={({ field }) => (
              <RHFSelect
                value={field.value}
                onChange={field.onChange}
                options={PROPERTY_TYPE_VALUES.map((v) => ({
                  value: v as PropertyType,
                  label: PROPERTY_TYPE_LABELS[v as PropertyType],
                }))}
              />
            )}
          />
        </Field>
        <Field
          label="Follow-up Status"
          required
          error={errors.followUpStatus?.message}
        >
          <Controller
            control={control}
            name="followUpStatus"
            render={({ field }) => (
              <RHFSelect
                value={field.value}
                onChange={field.onChange}
                options={FOLLOW_UP_STATUS_VALUES.map((v) => ({
                  value: v as FollowUpStatus,
                  label: FOLLOW_UP_STATUS_LABELS[v as FollowUpStatus],
                }))}
              />
            )}
          />
        </Field>
        <Field
          label="مشاور مسئول"
          required
          error={errors.assignedConsultantId?.message}
        >
          <Controller
            control={control}
            name="assignedConsultantId"
            render={({ field }) => (
              <RHFSelect
                value={field.value}
                onChange={field.onChange}
                placeholder="انتخاب مشاور"
                options={consultantOptions}
              />
            )}
          />
        </Field>
      </div>

      {/* Preferences */}
      <Field
        label="منطقه موردنظر"
        htmlFor="preferredArea"
        error={errors.preferredArea?.message}
      >
        <Input
          id="preferredArea"
          placeholder="e.g. سعادت‌آباد"
          {...register("preferredArea")}
        />
      </Field>

      {/* Tags */}
      <Field label="برچسب‌ها" error={errors.tags?.message}>
        <div className="space-y-2">
          <div className="flex gap-2">
            <Input
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                }
              }}
              placeholder="یک برچسب وارد کرده و Enter بزنید"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={addTag}
              aria-label="افزودن برچسب"
            >
              <PlusIcon />
            </Button>
          </div>
          {tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-1">
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="inline-flex size-3.5 items-center justify-center rounded-full hover:bg-muted"
                    aria-label={`Remove ${tag}`}
                  >
                    <XIcon className="size-2.5" />
                  </button>
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
      </Field>

      {/* Notes */}
      <Field label="یادداشت‌ها" htmlFor="notes" error={errors.notes?.message}>
        <Textarea
          id="notes"
          rows={3}
          placeholder="توضیحات تکمیلی درباره این مشتری…"
          {...register("notes")}
        />
      </Field>

      {/* Actions */}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="submit" disabled={busy}>
          {busy ? <Loader2Icon className="animate-spin" /> : null}
          {submitLabel ?? (isEdit ? "ذخیره تغییرات" : "ایجاد مشتری")}
        </Button>
      </div>
    </form>
  );
}

/** Re-export so external consumers can build a typed wrapper if needed. */
export type { Control, CustomerFormValues };
