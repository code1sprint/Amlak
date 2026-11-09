"use client";

import * as React from "react";
import { Controller, type UseFormReturn } from "react-hook-form";

import {
  DEED_STATUS_FORM_VALUES,
  DEED_STATUS_LABELS,
  DELIVERY_STATUS_LABELS,
  amenityGroupsForPropertyType,
  deedStatusesFieldLabel,
  isLand,
  isPreSaleListing,
  isShop,
} from "@/constants";
import { DealType, DeedStatus, DeliveryStatus } from "@/types";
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
  const dealType = watch("dealType");
  const landUseType = watch("landUseType");
  const land = isLand(propertyType);
  const shop = isShop(propertyType);
  const preSale = isPreSaleListing(propertyType, dealType);
  const isRent = dealType === DealType.RENT;
  const isSale = dealType === DealType.SALE;
  const isQuickEntry = isSale || isRent;
  const deedLabel = deedStatusesFieldLabel(propertyType);
  const amenityGroups = React.useMemo(
    () => amenityGroupsForPropertyType(propertyType, landUseType),
    [landUseType, propertyType],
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
      {!shop ? (
        <>
          <SectionTitle title={deedLabel} />
          <div className="space-y-2">
            <p className="text-sm font-medium">
              {deedLabel}{" "}
              {preSale || isQuickEntry ? (
                <span className="text-xs font-normal text-muted-foreground">
                  (اختیاری)
                </span>
              ) : (
                <span className="text-destructive">*</span>
              )}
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
        </>
      ) : null}

      {!preSale ? (
        <>
          <SectionTitle
            title={
              isRent
                ? "زمان تخلیه / تحویل به مستأجر"
                : shop
                  ? "زمان تخلیه / واگذاری"
                  : land
                    ? "زمان واگذاری"
                    : "تحویل و زمان سکونت"
            }
          />
          <Field
            label={
              isRent
                ? "ملک چه زمانی تخلیه و تحویل مستأجر می‌شود؟"
                : shop
                  ? "مغازه چه زمانی تخلیه یا واگذار می‌شود؟"
                  : land
                    ? "زمین چه زمانی قابل واگذاری است؟"
                    : "ملک چه زمانی آماده تحویل است؟"
            }
            required={!preSale && !isQuickEntry}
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
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          زمان تحویل تقریبی پیش‌فروش در اطلاعات پایه ثبت شده است؛ وضعیت تحویل
          آمادهٔ واحد در این مرحله اختیاری است.
        </p>
      )}

      <SectionTitle
        title={
          shop
            ? "ویژگی‌های مغازه"
            : land
              ? "انشعابات و ویژگی‌های زمین"
              : "امکانات رفاهی و تفریحی"
        }
        description={
          isQuickEntry
            ? "انتخاب امکانات و ویژگی‌ها برای این فایل اختیاری است."
            : shop
              ? "ویژگی‌های مغازه را انتخاب کنید. حداقل یک مورد لازم است."
              : land
                ? "انشعاب و ویژگی‌های واقعی قطعه را انتخاب کنید."
                : "با لمس برچسب‌ها، امکانات مورد نظر را انتخاب کنید."
        }
      />
      <p className="text-sm font-medium">
        {shop ? "ویژگی‌های مغازه" : land ? "ویژگی‌ها" : "امکانات"}{" "}
        {isQuickEntry ? (
          <span className="text-xs font-normal text-muted-foreground">(اختیاری)</span>
        ) : (
          <span className="text-destructive">*</span>
        )}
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
