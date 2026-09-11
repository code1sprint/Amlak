"use client";

import { Controller, type UseFormReturn } from "react-hook-form";

import {
  AMENITY_GROUPS,
  DEED_STATUS_LABELS,
  DELIVERY_STATUS_LABELS,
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
    formState: { errors },
  } = form;
  const deedStatuses = watch("deedStatuses") ?? [];
  const amenities = watch("amenities") ?? [];

  const toggleDeed = (status: DeedStatus) => {
    const next = deedStatuses.includes(status)
      ? deedStatuses.filter((s) => s !== status)
      : [...deedStatuses, status];
    setValue("deedStatuses", next, { shouldDirty: true });
  };

  const toggleAmenity = (item: string) => {
    const next = amenities.includes(item)
      ? amenities.filter((a) => a !== item)
      : [...amenities, item];
    setValue("amenities", next, { shouldDirty: true });
  };

  return (
    <div className="space-y-6">
      <SectionTitle title="وضعیت سند" />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {Object.values(DeedStatus).map((status) => (
          <label key={status} className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={deedStatuses.includes(status)}
              onCheckedChange={() => toggleDeed(status)}
            />
            <span>{DEED_STATUS_LABELS[status]}</span>
          </label>
        ))}
      </div>

      <SectionTitle title="تحویل و زمان سکونت" />
      <Field
        label="ملک چه زمانی آماده تحویل است؟"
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

      <div className="space-y-5">
        {AMENITY_GROUPS.map((group) => (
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
    </div>
  );
}
