"use client";

import * as React from "react";
import { Controller, useFieldArray, type UseFormReturn } from "react-hook-form";
import { PlusIcon, Trash2Icon } from "lucide-react";

import {
  BUILDING_YEAR_SPAN,
  DEAL_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
  USAGE_TYPE_LABELS,
  allowedUsagesForPropertyType,
  isHouseOrVilla,
} from "@/constants";
import { DealType, PropertyType, UsageType } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { buildingYearOptions, toPersianDigits } from "@/lib/jalali";
import { formatRoomsBreakdown, regularRooms } from "@/lib/property-rooms";
import { formatPropertyUsagePreview } from "@/lib/property-usage";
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
  TagToggle,
} from "../wizard-fields";

const ROOM_COUNT_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

function roomCountOptions(current?: number): number[] {
  const values = new Set<number>(ROOM_COUNT_OPTIONS);
  if (current !== undefined && current !== null && Number.isFinite(current) && current >= 0) {
    values.add(Math.trunc(current));
  }
  return [...values].sort((a, b) => a - b);
}

function roomCountLabel(n: number): string {
  return n === 0 ? "بدون خواب" : toPersianDigits(n);
}

function primaryUsageOptions(
  propertyType: PropertyType | "",
  current: UsageType | "",
): UsageType[] {
  const allowed = allowedUsagesForPropertyType(propertyType);
  if (current && current !== UsageType.MIXED && !allowed.includes(current)) {
    return [current, ...allowed];
  }
  if (current === UsageType.MIXED) {
    return [UsageType.MIXED, ...allowed];
  }
  return allowed;
}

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
    getValues,
    formState: { errors },
  } = form;
  const dealType = watch("dealType");
  const propertyType = watch("propertyType");
  const houseOrVilla = isHouseOrVilla(propertyType);
  const rooms = watch("rooms");
  const masterRooms = watch("masterRooms");
  const usageType = watch("usageType");
  const additionalUsageTypes = watch("additionalUsageTypes");
  const usageSections = watch("usageSections");
  const selectedAdditional = additionalUsageTypes ?? [];
  const isParticipation = dealType === DealType.PARTICIPATION;

  const usagePreview = React.useMemo(
    () =>
      formatPropertyUsagePreview(propertyType, [
        usageType,
        ...selectedAdditional,
        ...(usageSections ?? []).map((section) => section.usage),
      ]),
    [propertyType, selectedAdditional, usageSections, usageType],
  );

  const { fields, append, remove } = useFieldArray({
    control,
    name: "usageSections",
  });

  const allowedUsages = React.useMemo(
    () => allowedUsagesForPropertyType(propertyType),
    [propertyType],
  );
  const primaryOptions = React.useMemo(
    () => primaryUsageOptions(propertyType, usageType),
    [propertyType, usageType],
  );
  const additionalOptions = React.useMemo(
    () => allowedUsages.filter((usage) => usage !== usageType),
    [allowedUsages, usageType],
  );

  const previousPropertyType = React.useRef(propertyType);
  React.useEffect(() => {
    if (isParticipation) return;
    if (previousPropertyType.current === propertyType) return;
    previousPropertyType.current = propertyType;
    const currentUsage = getValues("usageType");
    const currentAdditional = getValues("additionalUsageTypes") ?? [];
    if (
      currentUsage &&
      currentUsage !== UsageType.MIXED &&
      !allowedUsages.includes(currentUsage)
    ) {
      setValue("usageType", allowedUsages[0] ?? "", {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
    const nextAdditional = currentAdditional.filter(
      (usage) => usage !== currentUsage && allowedUsages.includes(usage),
    );
    if (nextAdditional.length !== currentAdditional.length) {
      setValue("additionalUsageTypes", nextAdditional, { shouldDirty: true });
    }
    const sections = getValues("usageSections") ?? [];
    const nextSections = sections.map((section) =>
      section.usage &&
      section.usage !== UsageType.MIXED &&
      !allowedUsages.includes(section.usage)
        ? { ...section, usage: "" as const }
        : section,
    );
    if (nextSections.some((section, index) => section.usage !== sections[index]?.usage)) {
      setValue("usageSections", nextSections, { shouldDirty: true });
    }
    if (!isHouseOrVilla(propertyType)) {
      setValue("landArea", undefined, { shouldDirty: true });
      setValue("villaStructureType", "", { shouldDirty: true });
      setValue("villaPosition", "", { shouldDirty: true });
    }
  }, [
    allowedUsages,
    getValues,
    isParticipation,
    propertyType,
    setValue,
  ]);

  const toggleAdditional = (usage: UsageType) => {
    const selected = selectedAdditional.includes(usage);
    const next = selected
      ? selectedAdditional.filter((item) => item !== usage)
      : [...selectedAdditional, usage];
    setValue("additionalUsageTypes", next, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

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
            <Field label="کاربری اصلی" required error={errors.usageType?.message}>
              <Controller
                control={control}
                name="usageType"
                render={({ field }) => (
                  <RHFSelect
                    value={field.value || ("" as never)}
                    onChange={(v) => {
                      field.onChange(v);
                      if (v) {
                        setValue(
                          "additionalUsageTypes",
                          selectedAdditional.filter((item) => item !== v),
                          { shouldDirty: true },
                        );
                      }
                    }}
                    placeholder="انتخاب کاربری"
                    options={[
                      { value: "" as never, label: "—" },
                      ...primaryOptions.map((v) => ({
                        value: v,
                        label: USAGE_TYPE_LABELS[v],
                      })),
                    ]}
                  />
                )}
              />
            </Field>
          </div>

          {additionalOptions.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">کاربری‌های دیگر</p>
              <p className="text-xs text-muted-foreground">
                اگر ملک چند نوع استفاده دارد، کاربری‌های اضافه را انتخاب کنید.
                نمایش «مختلط» از روی همین انتخاب‌ها ساخته می‌شود.
              </p>
              <div className="flex flex-wrap gap-2">
                {additionalOptions.map((usage) => (
                  <TagToggle
                    key={usage}
                    label={USAGE_TYPE_LABELS[usage]}
                    selected={selectedAdditional.includes(usage)}
                    onToggle={() => toggleAdditional(usage)}
                  />
                ))}
              </div>
              {errors.additionalUsageTypes?.message ? (
                <p className="text-xs font-medium text-destructive">
                  {errors.additionalUsageTypes.message}
                </p>
              ) : null}
            </div>
          ) : null}

          {usagePreview ? (
            <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
              <p className="text-xs text-muted-foreground">پیش‌نمایش نوع و کاربری</p>
              <p className="mt-0.5 text-sm font-medium text-foreground">{usagePreview}</p>
            </div>
          ) : null}

          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium">جزئیات کاربری بخش‌ها</p>
              <p className="text-xs text-muted-foreground">
                اختیاری است. برای طبقات، محوطه یا بخش‌هایی با کاربری متفاوت ثبت کنید.
              </p>
            </div>
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="grid grid-cols-1 items-end gap-3 rounded-lg border border-border/60 p-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <Field
                  label="نام بخش"
                  htmlFor={`usage-section-name-${index}`}
                  error={errors.usageSections?.[index]?.name?.message}
                >
                  <Input
                    id={`usage-section-name-${index}`}
                    placeholder="مثلاً همکف، طبقه اول، محوطه"
                    {...register(`usageSections.${index}.name`)}
                  />
                </Field>
                <Field
                  label="کاربری"
                  error={errors.usageSections?.[index]?.usage?.message}
                >
                  <Controller
                    control={control}
                    name={`usageSections.${index}.usage`}
                    render={({ field: usageField }) => (
                      <RHFSelect
                        value={usageField.value || ("" as never)}
                        onChange={usageField.onChange}
                        placeholder="انتخاب کاربری"
                        options={[
                          { value: "" as never, label: "—" },
                          ...allowedUsages.map((v) => ({
                            value: v,
                            label: USAGE_TYPE_LABELS[v],
                          })),
                        ]}
                      />
                    )}
                  />
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="mb-0.5"
                  onClick={() => remove(index)}
                  aria-label="حذف بخش"
                >
                  <Trash2Icon className="text-destructive" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                append({
                  name: "",
                  usage: "",
                })
              }
            >
              <PlusIcon />
              افزودن بخش
            </Button>
          </div>

          {houseOrVilla ? (
            <>
              <SectionTitle
                title="مشخصات ابعاد و متراژ"
                description="متراژ زمین و بنا، تعداد اتاق و سال ساخت را وارد کنید."
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="متراژ زمین (متر مربع)"
                  htmlFor="landArea"
                  required
                  error={errors.landArea?.message}
                >
                  <NumberInput
                    id="landArea"
                    allowDecimal
                    placeholder="0"
                    {...register("landArea")}
                  />
                </Field>
                <Field
                  label="متراژ بنا (متر مربع)"
                  htmlFor="area"
                  required
                  error={errors.area?.message}
                >
                  <NumberInput
                    id="area"
                    allowDecimal
                    placeholder="0"
                    {...register("area")}
                  />
                </Field>
                <Field
                  label="تعداد اتاق"
                  htmlFor="rooms"
                  required
                  error={errors.rooms?.message}
                >
                  <Controller
                    control={control}
                    name="rooms"
                    render={({ field }) => (
                      <RHFSelect
                        ariaLabel="تعداد اتاق"
                        value={
                          field.value === undefined ||
                          field.value === null ||
                          Number.isNaN(Number(field.value))
                            ? SENTINEL
                            : String(field.value)
                        }
                        onChange={(v) => {
                          const next = v === SENTINEL ? undefined : Number(v);
                          field.onChange(next);
                          const currentMaster = getValues("masterRooms");
                          if (!next) {
                            setValue("masterRooms", 0, {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                            return;
                          }
                          if (
                            currentMaster === undefined ||
                            currentMaster === null ||
                            Number.isNaN(Number(currentMaster)) ||
                            currentMaster > next
                          ) {
                            setValue("masterRooms", undefined, {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                          }
                        }}
                        placeholder="انتخاب"
                        options={[
                          { value: SENTINEL, label: "—" },
                          ...roomCountOptions(
                            typeof field.value === "number" ? field.value : undefined,
                          ).map((n) => ({
                            value: String(n),
                            label: roomCountLabel(n),
                          })),
                        ]}
                      />
                    )}
                  />
                </Field>
                <Field
                  label="سال ساخت"
                  required
                  error={errors.buildingAge?.message}
                >
                  <Controller
                    control={control}
                    name="buildingAge"
                    render={({ field }) => (
                      <RHFSelect
                        value={field.value || (SENTINEL as never)}
                        onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                        placeholder="انتخاب سال ساخت"
                        options={[
                          { value: SENTINEL, label: "—" },
                          ...buildingYearOptions(BUILDING_YEAR_SPAN).map((year) => ({
                            value: year,
                            label: toPersianDigits(year),
                          })),
                        ]}
                      />
                    )}
                  />
                </Field>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="متراژ (متر مربع)" htmlFor="area" required error={errors.area?.message}>
                <NumberInput
                  id="area"
                  allowDecimal
                  placeholder="0"
                  {...register("area")}
                />
              </Field>
              <Field label="تعداد خواب" htmlFor="rooms" required error={errors.rooms?.message}>
                <Controller
                  control={control}
                  name="rooms"
                  render={({ field }) => (
                    <RHFSelect
                      ariaLabel="تعداد خواب"
                      value={
                        field.value === undefined ||
                        field.value === null ||
                        Number.isNaN(Number(field.value))
                          ? SENTINEL
                          : String(field.value)
                      }
                      onChange={(v) => {
                        const next = v === SENTINEL ? undefined : Number(v);
                        field.onChange(next);
                        const currentMaster = getValues("masterRooms");
                        if (!next) {
                          setValue("masterRooms", 0, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                          return;
                        }
                        if (
                          currentMaster === undefined ||
                          currentMaster === null ||
                          Number.isNaN(Number(currentMaster)) ||
                          currentMaster > next
                        ) {
                          setValue("masterRooms", undefined, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        }
                      }}
                      placeholder="انتخاب"
                      options={[
                        { value: SENTINEL, label: "—" },
                        ...roomCountOptions(
                          typeof field.value === "number" ? field.value : undefined,
                        ).map((n) => ({
                          value: String(n),
                          label: roomCountLabel(n),
                        })),
                      ]}
                    />
                  )}
                />
              </Field>
            </div>
          )}

          {typeof rooms === "number" && rooms > 0 ? (
            <div className="space-y-3 rounded-lg border border-border/60 p-3">
              <div>
                <p className="text-sm font-medium">
                  نوع خواب <span className="text-destructive">*</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  مشخص کنید چند خواب مستر و چند خواب عادی است. جمع باید برابر{" "}
                  {toPersianDigits(rooms)} خواب باشد.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-sm font-medium">مستر</p>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: rooms + 1 }, (_, count) => (
                      <ChoiceButton
                        key={`master-${count}`}
                        selected={masterRooms === count}
                        onClick={() =>
                          setValue("masterRooms", count, {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                      >
                        {toPersianDigits(count)}
                      </ChoiceButton>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium">عادی</p>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: rooms + 1 }, (_, count) => (
                      <ChoiceButton
                        key={`regular-${count}`}
                        selected={
                          masterRooms !== undefined &&
                          masterRooms !== null &&
                          !Number.isNaN(Number(masterRooms)) &&
                          regularRooms(rooms, masterRooms) === count
                        }
                        onClick={() =>
                          setValue("masterRooms", rooms - count, {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                      >
                        {toPersianDigits(count)}
                      </ChoiceButton>
                    ))}
                  </div>
                </div>
              </div>
              {masterRooms !== undefined &&
              masterRooms !== null &&
              !Number.isNaN(Number(masterRooms)) ? (
                <p className="text-sm text-muted-foreground">
                  {formatRoomsBreakdown(rooms, masterRooms)}
                </p>
              ) : null}
              {errors.masterRooms?.message ? (
                <p className="text-xs font-medium text-destructive">
                  {errors.masterRooms.message}
                </p>
              ) : null}
            </div>
          ) : null}
        </>
      ) : (
        <p className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
          با انتخاب مشارکت، در مراحل بعد اطلاعات زمین و سهم‌بندی ثبت می‌شود.
        </p>
      )}
    </div>
  );
}
