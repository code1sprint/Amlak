"use client";

import { Controller, type UseFormReturn } from "react-hook-form";

import {
  DEAL_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
  USAGE_TYPE_LABELS,
} from "@/constants";
import { DealType, PropertyType, UsageType } from "@/types";
import { Input } from "@/components/ui/input";
import {
  DEAL_TYPE_VALUES,
  PROPERTY_TYPE_VALUES,
  type PropertyFormValues,
} from "@/modules/properties/property-schema";
import {
  ChoiceButton,
  Field,
  RHFSelect,
  SectionTitle,
  SENTINEL,
} from "../wizard-fields";

export function BasicInfoStep({
  form,
  codeReadOnly = false,
  isEdit = false,
}: {
  form: UseFormReturn<PropertyFormValues>;
  /** When true, code is auto-assigned / locked and not editable. */
  codeReadOnly?: boolean;
  isEdit?: boolean;
}) {
  const {
    register,
    control,
    watch,
    setValue,
    formState: { errors },
  } = form;
  const dealType = watch("dealType");
  const isParticipation = dealType === DealType.PARTICIPATION;

  return (
    <div className="space-y-6">
      <SectionTitle
        title="اطلاعات پایه"
        description="نوع معامله و مشخصات اصلی ملک را وارد کنید."
      />

      <div className="space-y-2">
        <p className="text-sm font-medium">
          نوع معامله <span className="text-destructive">*</span>
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DEAL_TYPE_VALUES.map((v) => (
            <ChoiceButton
              key={v}
              selected={dealType === v}
              onClick={() =>
                setValue("dealType", v, { shouldDirty: true, shouldValidate: true })
              }
            >
              {DEAL_TYPE_LABELS[v]}
            </ChoiceButton>
          ))}
        </div>
        {errors.dealType?.message ? (
          <p className="text-xs font-medium text-destructive">
            {errors.dealType.message}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="عنوان ملک" htmlFor="title" required error={errors.title?.message}>
          <Input
            id="title"
            placeholder={
              isParticipation ? "مثلاً مشارکت ساخت در پونک" : "مثلاً آپارتمان لوکس سعادت‌آباد"
            }
            aria-invalid={Boolean(errors.title)}
            {...register("title")}
          />
        </Field>
        <Field
          label="کد ملک"
          htmlFor="code"
          required
          error={errors.code?.message}
        >
          <Input
            id="code"
            placeholder="P-0001"
            dir="ltr"
            className="text-left"
            disabled={codeReadOnly}
            readOnly={codeReadOnly}
            aria-invalid={Boolean(errors.code)}
            {...register("code")}
          />
          {codeReadOnly ? (
            <p className="mt-1 text-xs text-muted-foreground">
              {isEdit
                ? "کد ملک قابل ویرایش نیست"
                : "کد به‌صورت خودکار و ترتیبی اختصاص داده می‌شود"}
            </p>
          ) : null}
        </Field>
      </div>

      {!isParticipation ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="نوع ملک" required error={errors.propertyType?.message}>
              <Controller
                control={control}
                name="propertyType"
                render={({ field }) => (
                  <RHFSelect
                    value={field.value || (SENTINEL as never)}
                    onChange={(v) =>
                      field.onChange(v === SENTINEL ? "" : v)
                    }
                    placeholder="انتخاب نوع ملک"
                    options={[
                      { value: SENTINEL, label: "—" },
                      ...PROPERTY_TYPE_VALUES.map((v) => ({
                        value: v as PropertyType,
                        label: PROPERTY_TYPE_LABELS[v as PropertyType],
                      })),
                    ]}
                  />
                )}
              />
            </Field>
            <Field label="نوع کاربری" required error={errors.usageType?.message}>
              <Controller
                control={control}
                name="usageType"
                render={({ field }) => (
                  <RHFSelect
                    value={field.value || ("" as never)}
                    onChange={field.onChange}
                    placeholder="انتخاب کاربری"
                    options={[
                      { value: "" as never, label: "—" },
                      ...Object.values(UsageType).map((v) => ({
                        value: v,
                        label: USAGE_TYPE_LABELS[v],
                      })),
                    ]}
                  />
                )}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="متراژ (متر مربع)" htmlFor="area" required error={errors.area?.message}>
              <Input
                id="area"
                type="number"
                min={0}
                step="any"
                placeholder="0"
                {...register("area")}
              />
            </Field>
            <Field label="تعداد خواب" htmlFor="rooms" required error={errors.rooms?.message}>
              <Input
                id="rooms"
                type="number"
                min={0}
                step="1"
                placeholder="0"
                {...register("rooms")}
              />
            </Field>
          </div>
        </>
      ) : (
        <p className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
          با انتخاب مشارکت، در مراحل بعد اطلاعات زمین و سهم‌بندی ثبت می‌شود.
        </p>
      )}
    </div>
  );
}
