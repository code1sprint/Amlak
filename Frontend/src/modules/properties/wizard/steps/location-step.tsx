"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Controller, type UseFormReturn } from "react-hook-form";
import { MapPinIcon } from "lucide-react";

import {
  BUILDING_AGE_LABELS,
  IRANIAN_CITIES,
  IRANIAN_PROVINCES,
  TEHRAN_DISTRICTS,
  UNITS_PER_FLOOR_OPTIONS,
} from "@/constants";
import { BuildingAge } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { PropertyFormValues } from "@/modules/properties/property-schema";
import {
  Field,
  RHFSelect,
  SectionTitle,
  SENTINEL,
} from "../wizard-fields";

const LocationPicker = dynamic(
  () =>
    import("@/components/map/LocationPicker").then((m) => m.LocationPicker),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
      </div>
    ),
  },
);

export function LocationStep({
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
  const city = watch("city");
  const coordinates = watch("coordinates");
  const [pickerOpen, setPickerOpen] = React.useState(false);

  return (
    <div className="space-y-6">
      <SectionTitle title="موقعیت جغرافیایی" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="استان" required error={errors.province?.message}>
          <Controller
            control={control}
            name="province"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب استان"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...IRANIAN_PROVINCES.map((p) => ({ value: p, label: p })),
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
                placeholder="انتخاب شهر"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...IRANIAN_CITIES.map((c) => ({ value: c, label: c })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="محدوده / منطقه" required error={errors.district?.message}>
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
          {city && city !== "تهران" ? (
            <p className="text-[11px] text-muted-foreground">
              مناطق نمایش‌داده‌شده مربوط به تهران هستند.
            </p>
          ) : null}
        </Field>
      </div>

      <SectionTitle title="آدرس و پلاک" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="خیابان" htmlFor="street" error={errors.street?.message}>
          <Input id="street" {...register("street")} />
        </Field>
        <Field label="کوچه" htmlFor="alley" error={errors.alley?.message}>
          <Input id="alley" {...register("alley")} />
        </Field>
        <Field label="پلاک" htmlFor="plaque" error={errors.plaque?.message}>
          <Input id="plaque" {...register("plaque")} />
        </Field>
        <Field label="شماره واحد" htmlFor="unitNumber" error={errors.unitNumber?.message}>
          <Input id="unitNumber" {...register("unitNumber")} />
        </Field>
      </div>

      <SectionTitle title="جزئیات ساختمان و واحد" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field
          label="تعداد طبقات ساختمان"
          htmlFor="buildingFloors"
          error={errors.buildingFloors?.message}
        >
          <Input
            id="buildingFloors"
            type="number"
            min={0}
            {...register("buildingFloors")}
          />
        </Field>
        <Field label="واحد در هر طبقه" error={errors.unitsPerFloor?.message}>
          <Controller
            control={control}
            name="unitsPerFloor"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...UNITS_PER_FLOOR_OPTIONS.map((o) => ({ value: o, label: o })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="طبقه این واحد" htmlFor="floor" required error={errors.floor?.message}>
          <div className="space-y-2">
            <Input id="floor" type="number" step="1" {...register("floor")} />
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setValue("floor", 0, { shouldDirty: true, shouldValidate: true })
                }
              >
                همکف
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setValue("floor", -1, { shouldDirty: true, shouldValidate: true })
                }
              >
                منفی یک
              </Button>
            </div>
          </div>
        </Field>
        <Field label="سن بنا" required error={errors.buildingAge?.message}>
          <Controller
            control={control}
            name="buildingAge"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب سن بنا"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(BuildingAge).map((v) => ({
                    value: v,
                    label: BUILDING_AGE_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
      </div>

      <SectionTitle title="آدرس کامل و نقشه" />

      <Field label="آدرس کامل" htmlFor="fullAddress" error={errors.fullAddress?.message}>
        <Textarea id="fullAddress" rows={3} {...register("fullAddress")} />
      </Field>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">مکان روی نقشه</p>
          <Button
            type="button"
            variant={pickerOpen ? "secondary" : "outline"}
            size="sm"
            onClick={() => setPickerOpen((v) => !v)}
          >
            <MapPinIcon />
            {pickerOpen ? "بستن نقشه" : "انتخاب موقعیت"}
          </Button>
        </div>
        {pickerOpen ? (
          <div className="h-72 w-full overflow-hidden rounded-lg border border-border/60">
            <LocationPicker
              value={coordinates ?? null}
              onChange={(coords) =>
                setValue("coordinates", coords, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            />
          </div>
        ) : null}
        {coordinates ? (
          <p className="text-xs text-muted-foreground" dir="ltr">
            {coordinates.lat.toFixed(5)}, {coordinates.lng.toFixed(5)}
          </p>
        ) : null}
      </div>
    </div>
  );
}
