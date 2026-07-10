"use client";

/**
 * AMLAK CRM — Setting Form
 * -------------------------
 * Single reusable form for creating and editing application settings. Uses
 * React Hook Form with a Zod resolver for validation. Designed to be embedded
 * inside a Dialog on the settings page.
 *
 * Works in CREATE mode by default; pass an existing `setting` to switch to
 * EDIT mode.
 */

import * as React from "react";
import { type Resolver, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller } from "react-hook-form";

import { SETTING_CATEGORY_LABELS, SETTING_TYPE_LABELS } from "@/constants";
import {
  SettingType,
  type CreateSettingInput,
  type Setting,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { SelectField } from "@/components/ui/select-field";
import {
  SETTING_CATEGORY_VALUES,
  SETTING_TYPE_VALUES,
  settingDefaultValues,
  settingSchema,
  settingToFormValues,
  type SettingFormValues,
} from "./setting-schema";

export interface SettingFormProps {
  /** Existing setting for EDIT mode. Omit for CREATE mode. */
  setting?: Pick<Setting, "id"> & Partial<CreateSettingInput>;
  /** Fired with the form payload on a successful submit. */
  onSubmit: (values: CreateSettingInput) => void;
  /** Fired when the user cancels / closes the form. */
  onCancel?: () => void;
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

export function SettingForm({
  setting,
  onSubmit,
  onCancel,
  loading = false,
  className,
}: SettingFormProps) {
  const isEdit = Boolean(setting?.id);
  const isSelectType = setting?.type === SettingType.SELECT;

  const resolver = zodResolver(settingSchema) as unknown as Resolver<SettingFormValues>;

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<SettingFormValues>({
    resolver,
    defaultValues: setting
      ? settingToFormValues(setting)
      : settingDefaultValues,
  });

  const currentType = watch("type");

  function handleValid(values: SettingFormValues) {
    const input: CreateSettingInput = {
      key: values.key,
      label: values.label,
      value: values.value,
      category: values.category,
      type: values.type,
      description: values.description.trim() ? values.description.trim() : undefined,
      isActive: values.isActive,
    };

    // Only keep options for select-type settings.
    if (currentType === SettingType.SELECT) {
      input.options = (values.options ?? "")
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean);
    }

    onSubmit(input);
  }

  return (
    <form
      onSubmit={handleSubmit(handleValid)}
      className={className ?? "space-y-4"}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="کلید" htmlFor="s-key" error={errors.key?.message} required>
          <Input
            id="s-key"
            placeholder="company_name"
            disabled={isEdit}
            {...register("key")}
          />
        </Field>
        <Field label="برچسب" htmlFor="s-label" error={errors.label?.message} required>
          <Input id="s-label" placeholder="نام شرکت" {...register("label")} />
        </Field>
      </div>

      <Field label="مقدار" htmlFor="s-value" error={errors.value?.message}>
        <Textarea
          id="s-value"
          rows={currentType === SettingType.TEXTAREA ? 4 : 2}
          placeholder="مقدار تنظیم"
          {...register("value")}
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="دسته‌بندی"
          error={errors.category?.message}
          required
        >
          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <SelectField
                value={field.value}
                onValueChange={field.onChange}
                options={SETTING_CATEGORY_VALUES.map((c) => ({
                  value: c,
                  label: SETTING_CATEGORY_LABELS[c],
                }))}
                placeholder="انتخاب دسته"
                triggerClassName="h-9"
              />
            )}
          />
        </Field>
        <Field label="نوع" error={errors.type?.message} required>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <SelectField
                value={field.value}
                onValueChange={field.onChange}
                options={SETTING_TYPE_VALUES.map((t) => ({
                  value: t,
                  label: SETTING_TYPE_LABELS[t],
                }))}
                placeholder="انتخاب نوع"
                triggerClassName="h-9"
              />
            )}
          />
        </Field>
      </div>

      {currentType === SettingType.SELECT || isSelectType ? (
        <Field
          label="گزینه‌ها (با کاما جدا کنید)"
          htmlFor="s-options"
          error={errors.options?.message}
        >
          <Input
            id="s-options"
            placeholder="تومان, ریال, دلار"
            {...register("options")}
          />
        </Field>
      ) : null}

      <Field
        label="توضیحات"
        htmlFor="s-description"
        error={errors.description?.message}
      >
        <Textarea
          id="s-description"
          rows={2}
          placeholder="توضیح کوتاه درباره این تنظیم"
          {...register("description")}
        />
      </Field>

      <div className="flex items-center justify-between rounded-lg border p-3">
        <div className="space-y-0.5">
          <Label htmlFor="s-active">فعال</Label>
          <p className="text-xs text-muted-foreground">
            آیا این تنظیم فعال است؟
          </p>
        </div>
        <Controller
          control={control}
          name="isActive"
          render={({ field }) => (
            <Switch
              id="s-active"
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </div>

      {onCancel ? (
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            انصراف
          </Button>
          <Button type="submit" disabled={loading}>
            {isEdit ? "ذخیره تغییرات" : "ایجاد تنظیم"}
          </Button>
        </div>
      ) : null}
    </form>
  );
}

/** Exported to allow the page to build option lookups. */
export { SETTING_CATEGORY_LABELS, SETTING_TYPE_LABELS };
