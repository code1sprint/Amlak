"use client";

import * as React from "react";
import { Controller, type UseFormReturn, useFieldArray } from "react-hook-form";
import { PlusIcon, Trash2Icon } from "lucide-react";

import {
  LAND_POSITION_LABELS,
  OWNERSHIP_MODEL_LABELS,
  TEHRAN_DISTRICTS,
  IRAN_PROVINCE_NAMES,
  getCitiesForProvince,
  CARDINAL_ORIENTATION_OPTIONS,
  DUAL_FRONT_ORIENTATION_OPTIONS,
  PROPERTY_ORIENTATION_LABELS,
} from "@/constants";
import { LandPosition, OwnershipModel } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { PhoneInput } from "@/components/ui/phone-input";
import type { PropertyFormValues } from "@/modules/properties/property-schema";
import {
  Field,
  RHFSelect,
  SectionTitle,
  SENTINEL,
} from "../../wizard-fields";

export function ParticipationLocationStep({
  form,
}: {
  form: UseFormReturn<PropertyFormValues>;
}) {
  const {
    register,
    control,
    watch,
    setValue,
    formState: { errors },
  } = form;
  const province = watch("province");
  const city = watch("city");
  const participationLandPosition = watch("participation.landPosition");
  const cities = React.useMemo(
    () => getCitiesForProvince(province || ""),
    [province],
  );
  const orientationOptions =
    participationLandPosition === LandPosition.TWO_FRONT
      ? DUAL_FRONT_ORIENTATION_OPTIONS
      : CARDINAL_ORIENTATION_OPTIONS;
  const pErrors = errors.participation;

  return (
    <div className="space-y-6">
      <SectionTitle title="نوع فایل و رانج" />
      <Field
        label="رانج / محدوده فایل"
        htmlFor="fileRange"
        error={pErrors?.fileRange?.message}
      >
        <Input id="fileRange" placeholder="اختیاری" {...register("participation.fileRange")} />
      </Field>

      <SectionTitle title="اطلاعات موقعیت ملک" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="استان" error={errors.province?.message}>
          <Controller
            control={control}
            name="province"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => {
                  const next = v === SENTINEL ? "" : v;
                  field.onChange(next);
                  setValue("city", "", { shouldDirty: true, shouldValidate: true });
                }}
                placeholder="انتخاب استان"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...IRAN_PROVINCE_NAMES.map((p) => ({ value: p, label: p })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="شهر" required error={errors.city?.message}>
          <Controller
            control={control}
            name="city"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder={province ? "انتخاب شهر" : "ابتدا استان را انتخاب کنید"}
                options={[
                  { value: SENTINEL, label: "—" },
                  ...cities.map((c) => ({ value: c, label: c })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="محدوده / منطقه" required error={errors.district?.message}>
          {city === "تهران" ? (
            <Controller
              control={control}
              name="district"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب منطقه"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...TEHRAN_DISTRICTS.map((d) => ({ value: d, label: d })),
                  ]}
                />
              )}
            />
          ) : (
            <Input
              placeholder="نام محدوده / محله"
              {...register("district")}
            />
          )}
        </Field>
        <Field label="محله" htmlFor="neighborhood" error={pErrors?.neighborhood?.message}>
          <Input id="neighborhood" placeholder="اختیاری" {...register("participation.neighborhood")} />
        </Field>
        <Field label="خیابان" htmlFor="p-street" error={pErrors?.street?.message}>
          <Input id="p-street" placeholder="اختیاری (محرمانه)" {...register("participation.street")} />
        </Field>
        <Field label="کوچه" htmlFor="p-alley" error={pErrors?.alley?.message}>
          <Input id="p-alley" placeholder="اختیاری (محرمانه)" {...register("participation.alley")} />
        </Field>
        <Field label="پلاک" htmlFor="p-plaque" error={pErrors?.plaque?.message}>
          <NumberInput
            id="p-plaque"
            placeholder="اختیاری (محرمانه)"
            {...register("participation.plaque")}
          />
        </Field>
      </div>

      <SectionTitle title="اطلاعات کلی ملک" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="متراژ زمین / عرصه" htmlFor="landArea" required error={pErrors?.landArea?.message}>
          <NumberInput id="landArea" allowDecimal {...register("participation.landArea")} />
        </Field>
        <Field label="بر زمین / عرض" htmlFor="landFrontage" required error={pErrors?.landFrontage?.message}>
          <NumberInput
            id="landFrontage"
            allowDecimal
            {...register("participation.landFrontage")}
          />
        </Field>
        <Field label="موقعیت زمین" required error={pErrors?.landPosition?.message}>
          <Controller
            control={control}
            name="participation.landPosition"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(LandPosition).map((v) => ({
                    value: v,
                    label: LAND_POSITION_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
        <Field
          label="جهت زمین"
          required={participationLandPosition === LandPosition.TWO_FRONT}
          error={errors.orientation?.message}
        >
          <Controller
            control={control}
            name="orientation"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...orientationOptions.map((v) => ({
                    value: v,
                    label: PROPERTY_ORIENTATION_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="کاربری فعلی" htmlFor="currentUsage" error={pErrors?.currentUsage?.message}>
          <Input id="currentUsage" placeholder="اختیاری" {...register("participation.currentUsage")} />
        </Field>
      </div>

      <SectionTitle title="وضعیت مالکیت" />
      <Field label="وضعیت مالکیت" error={pErrors?.ownershipModel?.message} className="max-w-md">
        <Controller
          control={control}
          name="participation.ownershipModel"
          render={({ field }) => (
            <RHFSelect
              value={field.value || (SENTINEL as never)}
              onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
              placeholder="انتخاب"
              options={[
                { value: SENTINEL, label: "—" },
                ...Object.values(OwnershipModel).map((v) => ({
                  value: v,
                  label: OWNERSHIP_MODEL_LABELS[v],
                })),
              ]}
            />
          )}
        />
      </Field>
    </div>
  );
}

export function ParticipationOwnersStep({
  form,
}: {
  form: UseFormReturn<PropertyFormValues>;
}) {
  const { register, control, watch } = form;
  const { fields, append, remove } = useFieldArray({
    control,
    name: "participation.owners",
  });
  const owners = watch("participation.owners") ?? [];
  const totalShare = owners.reduce((sum, o) => sum + (Number(o.shareArea) || 0), 0);

  return (
    <div className="space-y-6">
      <SectionTitle
        title="اطلاعات مالکین"
        description="برای هر مالک، سهم و اطلاعات تماس را وارد کنید."
      />

      {fields.map((field, index) => (
        <div
          key={field.id}
          className="space-y-4 rounded-xl border border-border/60 p-4"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">مالک {index + 1}</p>
            {fields.length > 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => remove(index)}
                aria-label="حذف مالک"
              >
                <Trash2Icon className="text-destructive" />
              </Button>
            ) : null}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="نام و نام خانوادگی" htmlFor={`owner-name-${index}`} required={index === 0}>
              <Input
                id={`owner-name-${index}`}
                placeholder={index === 0 ? "نام مالک اصلی" : "اختیاری"}
                {...register(`participation.owners.${index}.name`)}
              />
            </Field>
            <Field label="شماره تماس" htmlFor={`owner-phone-${index}`} required={index === 0}>
              <Controller
                control={control}
                name={`participation.owners.${index}.phone`}
                render={({ field }) => (
                  <PhoneInput
                    id={`owner-phone-${index}`}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                  />
                )}
              />
            </Field>
            <Field label="متراژ سهم از زمین" htmlFor={`owner-share-${index}`}>
              <NumberInput
                id={`owner-share-${index}`}
                allowDecimal
                placeholder="اختیاری"
                {...register(`participation.owners.${index}.shareArea`)}
              />
            </Field>
            <Field label="وضعیت سند" htmlFor={`owner-deed-${index}`}>
              <Input
                id={`owner-deed-${index}`}
                placeholder="اختیاری"
                {...register(`participation.owners.${index}.deedStatus`)}
              />
            </Field>
            <Field label="مبلغ قرض‌الحسنه (بلاعوض)" htmlFor={`owner-qarz-${index}`}>
              <NumberInput
                id={`owner-qarz-${index}`}
                placeholder="اختیاری"
                {...register(`participation.owners.${index}.qarzAmount`)}
              />
            </Field>
            <Field label="زمان پرداخت" htmlFor={`owner-pay-${index}`}>
              <Input
                id={`owner-pay-${index}`}
                placeholder="اختیاری"
                {...register(`participation.owners.${index}.paymentTime`)}
              />
            </Field>
            <Field
              label="توضیحات"
              htmlFor={`owner-notes-${index}`}
              className="sm:col-span-2 lg:col-span-3"
            >
              <Input
                id={`owner-notes-${index}`}
                placeholder="اختیاری"
                {...register(`participation.owners.${index}.notes`)}
              />
            </Field>
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={() =>
          append({
            name: "",
            phone: "",
            shareArea: 0,
            deedStatus: "",
            qarzAmount: 0,
            paymentTime: "",
            notes: "",
          })
        }
      >
        <PlusIcon />
        افزودن مالک
      </Button>

      <div className="rounded-lg border border-border/60 bg-muted/30 px-4 py-3 text-sm">
        جمع متراژ سهم مالکین:{" "}
        <span className="font-semibold text-foreground">{totalShare}</span> متر
      </div>
    </div>
  );
}
