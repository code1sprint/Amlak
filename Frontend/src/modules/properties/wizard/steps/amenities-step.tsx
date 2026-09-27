"use client";

import * as React from "react";
import { Controller, type UseFormReturn } from "react-hook-form";

import {
  DEED_STATUS_FORM_VALUES,
  DEED_STATUS_LABELS,
  DELIVERY_STATUS_LABELS,
  amenityGroupsForPropertyType,
} from "@/constants";
import { DeedStatus, DeliveryStatus } from "@/types";
import { Checkbox } from "@/components/ui/checkbox";
import type { PropertyFormValues } from "@/modules/properties/property-schema";
import {
  Field,
  RHFSelect,
  SectionTitle,
  SENTINEL,
  TagToggle,
} from "../wizard-fields";

export function AmenitiesStep({
  form,
}: {
  form: UseFormReturn<PropertyFormValues>;
}) {
  const {
    control,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = form;
  const propertyType = watch("propertyType");
  const amenityGroups = React.useMemo(
    () => amenityGroupsForPropertyType(propertyType),
    [propertyType],
  );
  const allowedAmenityItems = React.useMemo(
    () => new Set(amenityGroups.flatMap((group) => group.items)),
    [amenityGroups],
  );
  const deedStatuses = watch("deedStatuses") ?? [];
  const amenities = watch("amenities") ?? [];

  React.useEffect(() => {
    const current = getValues("amenities") ?? [];
    const next = current.filter((item) => allowedAmenityItems.has(item));
    if (next.length !== current.length) {
      setValue("amenities", next, { shouldDirty: true, shouldValidate: true });
    }
  }, [allowedAmenityItems, getValues, setValue]);
  const deedOptions = [
    ...DEED_STATUS_FORM_VALUES,
    ...deedStatuses.filter((status) => !DEED_STATUS_FORM_VALUES.includes(status)),
  ];

  const toggleDeed = (status: DeedStatus) => {
    const next = deedStatuses.includes(status)
      ? deedStatuses.filter((s) => s !== status)
      : [...deedStatuses, status];
    setValue("deedStatuses", next, { shouldDirty: true, shouldValidate: true });
  };

  const toggleAmenity = (item: string) => {
    const next = amenities.includes(item)
      ? amenities.filter((a) => a !== item)
      : [...amenities, item];
    setValue("amenities", next, { shouldDirty: true, shouldValidate: true });
  };

  return (
    <div className="space-y-6">
      <SectionTitle title="وضعیت سند" />
      <div className="space-y-2">
        <p className="text-sm font-medium">
          وضعیت سند <span className="text-destructive">*</span>
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {deedOptions.map((status) => (
            <label key={status} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={deedStatuses.includes(status)}
                onCheckedChange={() => toggleDeed(status)}
              />
              <span>{DEED_STATUS_LABELS[status]}</span>
            </label>
          ))}
        </div>
        {errors.deedStatuses?.message ? (
          <p className="text-xs font-medium text-destructive">
            {errors.deedStatuses.message}
          </p>
        ) : null}
      </div>

      <SectionTitle title="تحویل و زمان سکونت" />
      <Field
        label="ملک چه زمانی آماده تحویل است؟"
        required
        error={errors.deliveryStatus?.message}
        className="max-w-md"
      >
        <Controller
          control={control}
          name="deliveryStatus"
          render={({ field }) => (
            <RHFSelect
              value={field.value || (SENTINEL as never)}
              onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
              placeholder="انتخاب"
              options={[
                { value: SENTINEL, label: "—" },
                ...Object.values(DeliveryStatus).map((v) => ({
                  value: v,
                  label: DELIVERY_STATUS_LABELS[v],
                })),
              ]}
            />
          )}
        />
      </Field>

      <SectionTitle
        title="امکانات رفاهی و تفریحی"
        description="با لمس برچسب‌ها، امکانات مورد نظر را انتخاب کنید."
      />
      <p className="text-sm font-medium">
        امکانات <span className="text-destructive">*</span>
      </p>

      <div className="space-y-5">
        {amenityGroups.map((group) => (
          <div key={group.title} className="space-y-2">
            <p className="text-sm font-medium text-foreground">{group.title}</p>
            <div className="flex flex-wrap gap-2">
              {group.items.map((item) => (
                <TagToggle
                  key={item}
                  label={item}
                  selected={amenities.includes(item)}
                  onToggle={() => toggleAmenity(item)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      {errors.amenities?.message ? (
        <p className="text-xs font-medium text-destructive">
          {errors.amenities.message}
        </p>
      ) : null}
    </div>
  );
}
