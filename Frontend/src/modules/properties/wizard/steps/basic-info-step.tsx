"use client";

import * as React from "react";
import { Controller, useFieldArray, type UseFormReturn } from "react-hook-form";
import { PlusIcon, Trash2Icon } from "lucide-react";

import {
  BUILDING_YEAR_SPAN,
  CONSTRUCTION_STAGE_LABELS,
  DEAL_TYPE_LABELS,
  DELIVERY_SEASON_LABELS,
  LAND_PLACEMENT_LABELS,
  LAND_SUITABILITIES_BY_USE,
  LAND_USE_TYPE_LABELS,
  CARDINAL_ORIENTATION_OPTIONS,
  DUAL_FRONT_ORIENTATION_OPTIONS,
  PROPERTY_ORIENTATION_LABELS,
  PRE_SALE_DELIVERY_YEAR_HORIZON,
  PRE_SALE_SELECTABLE_PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  RENT_CONTRACT_TYPE_LABELS,
  RENT_SELECTABLE_PROPERTY_TYPES,
  SELECTABLE_PROPERTY_TYPES,
  USAGE_TYPE_LABELS,
  SHOP_FLOOR_LABELS,
  SHOP_PLACEMENT_LABELS,
  allowedUsagesForPropertyType,
  amenityGroupsForPropertyType,
  isConditionAllowedForPropertyType,
  isHouseOrVilla,
  isIndustrial,
  isLand,
  isPreSaleListing,
  isShop,
  isWholeBuilding,
  preSaleUsesUnitStack,
  requiresRentFurnishing,
  requiresCommercialRentSubject,
  selectablePropertyTypeValue,
  supportsPreSalePropertyType,
  supportsRentPropertyType,
} from "@/constants";
import {
  ConstructionStage,
  DealType,
  DeliverySeason,
  LandPlacement,
  LandUseType,
  LeaseDuration,
  ListingMode,
  PropertyType,
  RentContractType,
  ShopFloor,
  ShopPlacement,
  UsageType,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { buildingYearOptions, deliveryYearOptions, toPersianDigits } from "@/lib/jalali";
import { formatRoomsBreakdown, regularRooms } from "@/lib/property-rooms";
import {
  computeUsageSectionsAreaSummary,
  formatPropertyUsagePreview,
} from "@/lib/property-usage";
import {
  DEAL_TYPE_VALUES,
  clearedPreSaleFormValues,
  clearedRentFormValues,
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
  const isSale = dealType === DealType.SALE;
  const propertyType = watch("propertyType");
  const houseOrVilla = isHouseOrVilla(propertyType);
  const land = isLand(propertyType);
  const shop = isShop(propertyType);
  const industrial = isIndustrial(propertyType);
  const wholeBuilding = isWholeBuilding(propertyType);
  const preSale = isPreSaleListing(propertyType, dealType);
  const area = watch("area");
  const rooms = watch("rooms");
  const masterRooms = watch("masterRooms");
  const usageType = watch("usageType");
  const additionalUsageTypes = watch("additionalUsageTypes");
  const usageSections = watch("usageSections");
  const unitUnassigned = watch("unitUnassigned");
  const landPlacement = watch("landPlacement");
  const landOrientationOptions =
    landPlacement === LandPlacement.TWO_FRONT
      ? DUAL_FRONT_ORIENTATION_OPTIONS
      : CARDINAL_ORIENTATION_OPTIONS;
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

  const {
    sectionsSum: sectionsAreaSum,
    totalArea: numericTotalArea,
    hasMismatch: hasSectionAreaMismatch,
  } = React.useMemo(
    () => computeUsageSectionsAreaSummary(usageSections, area),
    [area, usageSections],
  );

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
    if (!isHouseOrVilla(propertyType) && !isWholeBuilding(propertyType) && !isIndustrial(propertyType)) {
      setValue("landArea", undefined, { shouldDirty: true });
    }
    if (!isHouseOrVilla(propertyType)) {
      setValue("villaStructureType", "", { shouldDirty: true });
      setValue("villaPosition", "", { shouldDirty: true });
    }
    if (!isIndustrial(propertyType)) {
      setValue("industrialStructureType", "", { shouldDirty: true });
      setValue("ceilingHeight", undefined, { shouldDirty: true });
      setValue("powerAmperage", undefined, { shouldDirty: true });
    } else {
      setValue("rooms", 0, { shouldDirty: true });
      setValue("masterRooms", 0, { shouldDirty: true });
    }
    if (!isLand(propertyType)) {
      setValue("landWidth", undefined, { shouldDirty: true });
      setValue("landDepth", undefined, { shouldDirty: true });
      setValue("passageWidth", undefined, { shouldDirty: true });
      setValue("buildingDensity", undefined, { shouldDirty: true });
      setValue("occupancyRatio", undefined, { shouldDirty: true });
      setValue("allowedFloors", undefined, { shouldDirty: true });
      setValue("landPlacement", "", { shouldDirty: true });
      setValue("landUseType", "", { shouldDirty: true });
      setValue("hasDilapidatedBuilding", false, { shouldDirty: true });
      setValue("existingBuildingArea", undefined, { shouldDirty: true });
      setValue("hasMunicipalCorrection", false, { shouldDirty: true });
      setValue("municipalCorrectionArea", undefined, { shouldDirty: true });
      setValue("exchangeable", false, { shouldDirty: true });
      setValue("landSuitabilities", [], { shouldDirty: true });
      setValue("constructionPermit", "", { shouldDirty: true });
      if (!isIndustrial(propertyType)) {
        setValue("hasThreePhasePower", false, { shouldDirty: true });
      }
      setValue("commercialGroundFloor", false, { shouldDirty: true });
      setValue("requiredParkingCount", undefined, { shouldDirty: true });
    } else {
      // Land uses landUseType only — clear primary/secondary usage fields.
      setValue("usageType", "", { shouldDirty: true, shouldValidate: true });
      setValue("additionalUsageTypes", [], { shouldDirty: true });
      setValue("usageSections", [], { shouldDirty: true });
      setValue("rooms", 0, { shouldDirty: true });
      setValue("masterRooms", 0, { shouldDirty: true });
    }
    if (!isShop(propertyType)) {
      setValue("shopFrontage", undefined, { shouldDirty: true });
      setValue("shopFloor", "", { shouldDirty: true });
      setValue("shopPlacement", "", { shouldDirty: true });
      setValue("shopTenure", "", { shouldDirty: true });
      setValue("shopOccupancy", "", { shouldDirty: true });
    } else {
      setValue("rooms", 0, { shouldDirty: true });
      setValue("masterRooms", 0, { shouldDirty: true });
    }
    if (!supportsPreSalePropertyType(propertyType)) {
      for (const [key, value] of Object.entries(clearedPreSaleFormValues)) {
        setValue(key as keyof PropertyFormValues, value as never, { shouldDirty: true });
      }
    } else if (!preSaleUsesUnitStack(propertyType)) {
      setValue("unitUnassigned", false, { shouldDirty: true });
    }
    if (!requiresRentFurnishing(propertyType)) {
      setValue("furnishing", "", { shouldDirty: true });
    }
    if (!requiresCommercialRentSubject(propertyType)) {
      setValue("commercialRentSubject", "", { shouldDirty: true });
    }
    const currentCondition = getValues("propertyCondition");
    if (
      currentCondition &&
      !isConditionAllowedForPropertyType(propertyType, currentCondition)
    ) {
      setValue("propertyCondition", "", { shouldDirty: true, shouldValidate: true });
    }
    const allowedAmenities = new Set(
      amenityGroupsForPropertyType(propertyType, getValues("landUseType")).flatMap(
        (group) => group.items,
      ),
    );
    const currentAmenities = getValues("amenities") ?? [];
    const nextAmenities = currentAmenities.filter((item) =>
      allowedAmenities.has(item),
    );
    if (nextAmenities.length !== currentAmenities.length) {
      setValue("amenities", nextAmenities, { shouldDirty: true, shouldValidate: true });
    }
  }, [
    allowedUsages,
    getValues,
    isParticipation,
    propertyType,
    setValue,
  ]);

  const previousDealType = React.useRef(dealType);
  React.useEffect(() => {
    if (isParticipation) return;
    if (previousDealType.current === dealType) return;
    previousDealType.current = dealType;
    const nextMode =
      dealType === DealType.PRE_SALE && supportsPreSalePropertyType(propertyType)
        ? ListingMode.PRE_SALE
        : ListingMode.READY;
    setValue("listingMode", nextMode, { shouldDirty: true });
    if (dealType === DealType.PRE_SALE) {
      if (propertyType && !supportsPreSalePropertyType(propertyType)) {
        setValue("propertyType", "", {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      for (const [key, value] of Object.entries(clearedRentFormValues)) {
        setValue(key as keyof PropertyFormValues, value as never, { shouldDirty: true });
      }
    } else if (dealType === DealType.RENT) {
      if (propertyType && !supportsRentPropertyType(propertyType)) {
        setValue("propertyType", "", {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      setValue("leaseDuration", LeaseDuration.ONE_YEAR, { shouldDirty: true });
      setValue("price", undefined, { shouldDirty: true });
      setValue("pricePerMeter", undefined, { shouldDirty: true });
      setValue("priceNegotiable", false, { shouldDirty: true });
      for (const [key, value] of Object.entries(clearedPreSaleFormValues)) {
        setValue(key as keyof PropertyFormValues, value as never, { shouldDirty: true });
      }
    } else {
      setValue("projectName", "", { shouldDirty: true });
      setValue("developerName", "", { shouldDirty: true });
      setValue("projectPhase", "", { shouldDirty: true });
      setValue("unitUnassigned", false, { shouldDirty: true });
      setValue("expectedDeliveryJalali", "", { shouldDirty: true });
      setValue("expectedDeliverySeason", "", { shouldDirty: true });
      setValue("constructionProgress", "", { shouldDirty: true });
      setValue("progressPercent", undefined, { shouldDirty: true });
      setValue("downPayment", undefined, { shouldDirty: true });
      setValue("installmentCount", undefined, { shouldDirty: true });
      setValue("installmentAmount", undefined, { shouldDirty: true });
      setValue("deliveryPayment", undefined, { shouldDirty: true });
      setValue("preSaleContractStatus", "", { shouldDirty: true });
      setValue("hasBuildingPermit", undefined, { shouldDirty: true });
      for (const [key, value] of Object.entries(clearedRentFormValues)) {
        setValue(key as keyof PropertyFormValues, value as never, { shouldDirty: true });
      }
    }
  }, [dealType, isParticipation, propertyType, setValue]);

  const propertyTypeOptions = React.useMemo(
    () =>
      dealType === DealType.PRE_SALE
        ? PRE_SALE_SELECTABLE_PROPERTY_TYPES
        : dealType === DealType.RENT
          ? RENT_SELECTABLE_PROPERTY_TYPES
          : SELECTABLE_PROPERTY_TYPES,
    [dealType],
  );

  // Keep listingMode in sync when property type changes under PRE_SALE deal.
  React.useEffect(() => {
    if (isParticipation) return;
    if (dealType !== DealType.PRE_SALE) return;
    const nextMode = supportsPreSalePropertyType(propertyType)
      ? ListingMode.PRE_SALE
      : ListingMode.READY;
    if (getValues("listingMode") !== nextMode) {
      setValue("listingMode", nextMode, { shouldDirty: true });
    }
  }, [dealType, getValues, isParticipation, propertyType, setValue]);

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
                    value={
                      selectablePropertyTypeValue(
                        field.value as PropertyType | "",
                      ) || (SENTINEL as never)
                    }
                    onChange={(v) =>
                      field.onChange(v === SENTINEL ? "" : v)
                    }
                    placeholder="انتخاب نوع ملک"
                    options={[
                      { value: SENTINEL, label: "—" },
                      ...propertyTypeOptions.map((v) => ({
                        value: v,
                        label: PROPERTY_TYPE_LABELS[v],
                      })),
                    ]}
                  />
                )}
              />
            </Field>
            {!land ? (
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
            ) : null}
          </div>

          {dealType === DealType.RENT &&
          propertyType &&
          supportsRentPropertyType(propertyType) ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">
                نوع قرارداد اجاره <span className="text-destructive">*</span>
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {Object.values(RentContractType).map((v) => (
                  <ChoiceButton
                    key={v}
                    selected={watch("rentContractType") === v}
                    onClick={() => {
                      setValue("rentContractType", v, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                      if (v === RentContractType.MORTGAGE_ONLY) {
                        setValue("rent", 0, { shouldDirty: true, shouldValidate: true });
                      }
                    }}
                  >
                    {RENT_CONTRACT_TYPE_LABELS[v]}
                  </ChoiceButton>
                ))}
              </div>
              {errors.rentContractType?.message ? (
                <p className="text-xs font-medium text-destructive">
                  {errors.rentContractType.message}
                </p>
              ) : null}
            </div>
          ) : null}

          {preSale ? (
            <div className="space-y-4 rounded-lg border border-border/60 p-4">
              <SectionTitle
                title="اطلاعات پیش‌فروش"
                description="ثبت حداقل نام پروژه یا سازنده، مرحله ساخت و زمان تحویل الزامی است."
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="نام پروژه / مجتمع"
                  htmlFor="projectName"
                  error={errors.projectName?.message}
                >
                  <Input id="projectName" placeholder="نام پروژه یا مجتمع" {...register("projectName")} />
                </Field>
                <Field
                  label="سازنده / شرکت"
                  htmlFor="developerName"
                  error={errors.developerName?.message}
                >
                  <Input id="developerName" placeholder="نام سازنده یا شرکت" {...register("developerName")} />
                </Field>
                <Field
                  label="فاز / بلوک"
                  htmlFor="projectPhase"
                  error={errors.projectPhase?.message}
                >
                  <Input id="projectPhase" placeholder="اختیاری" {...register("projectPhase")} />
                </Field>
                <Field
                  label="مرحله ساخت"
                  required
                  error={errors.constructionProgress?.message}
                >
                  <Controller
                    control={control}
                    name="constructionProgress"
                    render={({ field }) => (
                      <RHFSelect
                        value={field.value || (SENTINEL as never)}
                        onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                        placeholder="انتخاب مرحله"
                        options={[
                          { value: SENTINEL, label: "—" },
                          ...Object.values(ConstructionStage).map((v) => ({
                            value: v,
                            label: CONSTRUCTION_STAGE_LABELS[v],
                          })),
                        ]}
                      />
                    )}
                  />
                </Field>
                <Field
                  label="درصد پیشرفت (اختیاری)"
                  htmlFor="progressPercent"
                  error={errors.progressPercent?.message}
                >
                  <NumberInput
                    id="progressPercent"
                    placeholder="۰ تا ۱۰۰"
                    {...register("progressPercent")}
                  />
                </Field>
                <Field
                  label="سال تحویل تقریبی"
                  required
                  error={errors.expectedDeliveryJalali?.message}
                >
                  <Controller
                    control={control}
                    name="expectedDeliveryJalali"
                    render={({ field }) => (
                      <RHFSelect
                        value={field.value || (SENTINEL as never)}
                        onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                        placeholder="انتخاب سال"
                        options={[
                          { value: SENTINEL, label: "—" },
                          ...deliveryYearOptions(PRE_SALE_DELIVERY_YEAR_HORIZON).map(
                            (year) => ({
                              value: year,
                              label: toPersianDigits(year),
                            }),
                          ),
                        ]}
                      />
                    )}
                  />
                </Field>
                <Field
                  label="فصل تحویل (اختیاری)"
                  error={errors.expectedDeliverySeason?.message}
                >
                  <Controller
                    control={control}
                    name="expectedDeliverySeason"
                    render={({ field }) => (
                      <RHFSelect
                        value={field.value || (SENTINEL as never)}
                        onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                        placeholder="بدون فصل"
                        options={[
                          { value: SENTINEL, label: "—" },
                          ...Object.values(DeliverySeason).map((v) => ({
                            value: v,
                            label: DELIVERY_SEASON_LABELS[v],
                          })),
                        ]}
                      />
                    )}
                  />
                </Field>
              </div>
              {preSaleUsesUnitStack(propertyType) ? (
                <>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={Boolean(unitUnassigned)}
                      onCheckedChange={(checked) =>
                        setValue("unitUnassigned", Boolean(checked), {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                    />
                    واحد تخصیص‌نیافته (شماره واحد اختیاری می‌شود)
                  </label>
                  {errors.unitUnassigned?.message ? (
                    <p className="text-xs font-medium text-destructive">
                      {errors.unitUnassigned.message}
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>
          ) : null}

          {!land && additionalOptions.length > 0 ? (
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

          {!land && usagePreview ? (
            <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
              <p className="text-xs text-muted-foreground">پیش‌نمایش نوع و کاربری</p>
              <p className="mt-0.5 text-sm font-medium text-foreground">{usagePreview}</p>
            </div>
          ) : null}

          {!land && !shop ? (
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
                className="grid grid-cols-1 items-start gap-3 rounded-lg border border-border/60 p-3 sm:grid-cols-[1fr_1fr_150px_auto]"
              >
                <Field
                  label="نام بخش"
                  htmlFor={`usage-section-name-${index}`}
                  error={errors.usageSections?.[index]?.name?.message}
                >
                  <Input
                    id={`usage-section-name-${index}`}
                    placeholder="مثلاً همکف، طبقه اول، بهارخواب"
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
                <Field
                  label="متراژ (متر)"
                  htmlFor={`usage-section-area-${index}`}
                  error={errors.usageSections?.[index]?.area?.message}
                >
                  <NumberInput
                    id={`usage-section-area-${index}`}
                    allowDecimal
                    placeholder="اختیاری"
                    {...register(`usageSections.${index}.area`)}
                  />
                </Field>
                <div className="flex items-center sm:mt-5 sm:h-11 md:h-8">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => remove(index)}
                    aria-label="حذف بخش"
                  >
                    <Trash2Icon className="text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
            {sectionsAreaSum > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-xs">
                <div className="space-y-0.5">
                  <p className="font-medium text-foreground">
                    مجموع متراژ بخش‌ها: {toPersianDigits(sectionsAreaSum)} متر مربع
                  </p>
                  {hasSectionAreaMismatch && numericTotalArea !== undefined ? (
                    <p className="text-amber-600 dark:text-amber-400">
                      با متراژ کل ثبت‌شده ({toPersianDigits(numericTotalArea)} متر) تفاوت دارد (ممکن است بابت مشاعات یا بالکن باشد).
                    </p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setValue("area", sectionsAreaSum, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                >
                  اعمال به متراژ کل
                </Button>
              </div>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                append({
                  name: "",
                  usage: "",
                  area: undefined,
                })
              }
            >
              <PlusIcon />
              افزودن بخش
            </Button>
          </div>
          ) : null}

          {land ? (
            <>
              <SectionTitle
                title="مشخصات زمین و ابعاد"
                description="برای زمین‌های شهری، املاک فرسوده و مناسب ساخت‌وساز."
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="متراژ کل (متر مربع)"
                  htmlFor="area"
                  required
                  error={errors.area?.message}
                >
                  <NumberInput id="area" allowDecimal placeholder="0" {...register("area")} />
                </Field>
                <Field
                  label="عرض ملک (متر)"
                  htmlFor="landWidth"
                  required
                  error={errors.landWidth?.message}
                >
                  <NumberInput
                    id="landWidth"
                    allowDecimal
                    placeholder="0"
                    {...register("landWidth")}
                  />
                </Field>
                <Field
                  label="طول / عمق ملک (متر)"
                  htmlFor="landDepth"
                  required
                  error={errors.landDepth?.message}
                >
                  <NumberInput
                    id="landDepth"
                    allowDecimal
                    placeholder="0"
                    {...register("landDepth")}
                  />
                </Field>
                <Field
                  label="عرض گذر (متر)"
                  htmlFor="passageWidth"
                  required
                  error={errors.passageWidth?.message}
                >
                  <NumberInput
                    id="passageWidth"
                    allowDecimal
                    placeholder="0"
                    {...register("passageWidth")}
                  />
                </Field>
                <Field
                  label="تراکم ساخت (درصد)"
                  htmlFor="buildingDensity"
                  required
                  error={errors.buildingDensity?.message}
                >
                  <NumberInput
                    id="buildingDensity"
                    allowDecimal
                    placeholder="0"
                    {...register("buildingDensity")}
                  />
                </Field>
                <Field
                  label="سطح اشغال (درصد)"
                  htmlFor="occupancyRatio"
                  required
                  error={errors.occupancyRatio?.message}
                >
                  <NumberInput
                    id="occupancyRatio"
                    allowDecimal
                    placeholder="0"
                    {...register("occupancyRatio")}
                  />
                </Field>
                <Field
                  label="موقعیت قرارگیری"
                  required
                  error={errors.landPlacement?.message}
                >
                  <Controller
                    control={control}
                    name="landPlacement"
                    render={({ field }) => (
                      <RHFSelect
                        value={field.value || (SENTINEL as never)}
                        onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                        placeholder="انتخاب"
                        options={[
                          { value: SENTINEL, label: "—" },
                          ...Object.values(LandPlacement).map((v) => ({
                            value: v,
                            label: LAND_PLACEMENT_LABELS[v],
                          })),
                        ]}
                      />
                    )}
                  />
                </Field>
                <Field
                  label="جهت زمین"
                  required={landPlacement === LandPlacement.TWO_FRONT}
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
                          ...landOrientationOptions.map((v) => ({
                            value: v,
                            label: PROPERTY_ORIENTATION_LABELS[v],
                          })),
                        ]}
                      />
                    )}
                  />
                </Field>
                <Field
                  label="کاربری طبق طرح"
                  required
                  error={errors.landUseType?.message}
                >
                  <Controller
                    control={control}
                    name="landUseType"
                    render={({ field }) => (
                      <RHFSelect
                        value={field.value || (SENTINEL as never)}
                        onChange={(v) => {
                          const next = v === SENTINEL ? "" : (v as LandUseType);
                          field.onChange(next);
                          const currentSuits = getValues("landSuitabilities") ?? [];
                          if (next) {
                            const allowed = new Set(LAND_SUITABILITIES_BY_USE[next]);
                            const filtered = currentSuits.filter((item) =>
                              allowed.has(item),
                            );
                            if (filtered.length !== currentSuits.length) {
                              setValue("landSuitabilities", filtered, {
                                shouldDirty: true,
                                shouldValidate: true,
                              });
                            }
                          }
                          if (next === LandUseType.MIXED) {
                            setValue("commercialGroundFloor", true, { shouldDirty: true });
                          } else {
                            setValue("commercialGroundFloor", false, { shouldDirty: true });
                          }
                          if (
                            next !== LandUseType.COMMERCIAL &&
                            next !== LandUseType.MIXED
                          ) {
                            setValue("hasThreePhasePower", false, { shouldDirty: true });
                          }
                          if (next !== LandUseType.OFFICE) {
                            setValue("requiredParkingCount", undefined, {
                              shouldDirty: true,
                            });
                          }
                        }}
                        placeholder="انتخاب"
                        options={[
                          { value: SENTINEL, label: "—" },
                          ...Object.values(LandUseType).map((v) => ({
                            value: v,
                            label: LAND_USE_TYPE_LABELS[v],
                          })),
                        ]}
                      />
                    )}
                  />
                </Field>
                <Field
                  label="اصلاحی شهرداری"
                  required
                  error={errors.hasMunicipalCorrection?.message}
                >
                  <Controller
                    control={control}
                    name="hasMunicipalCorrection"
                    render={({ field }) => (
                      <RHFSelect
                        value={field.value ? "true" : "false"}
                        onChange={(v) => {
                          const has = v === "true";
                          field.onChange(has);
                          if (!has) {
                            setValue("municipalCorrectionArea", undefined, {
                              shouldDirty: true,
                            });
                          }
                        }}
                        placeholder="انتخاب"
                        options={[
                          { value: "false", label: "ندارد" },
                          { value: "true", label: "دارد" },
                        ]}
                      />
                    )}
                  />
                </Field>
                {watch("hasMunicipalCorrection") ? (
                  <Field
                    label="متراژ اصلاحی (متر)"
                    htmlFor="municipalCorrectionArea"
                    required
                    error={errors.municipalCorrectionArea?.message}
                  >
                    <NumberInput
                      id="municipalCorrectionArea"
                      allowDecimal
                      placeholder="0"
                      {...register("municipalCorrectionArea")}
                    />
                  </Field>
                ) : null}
              </div>
            </>
          ) : houseOrVilla ? (
            <>
              <SectionTitle
                title="مشخصات ابعاد و متراژ"
                description={
                  preSale
                    ? "متراژ زمین و بنا و تعداد اتاق را وارد کنید. سال تحویل به‌جای سال ساخت استفاده می‌شود."
                    : "متراژ زمین و بنا، تعداد اتاق و سال ساخت را وارد کنید."
                }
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
                {!preSale ? (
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
                ) : null}
              </div>
            </>
          ) : shop ? (
            <>
              <SectionTitle
                title="مشخصات مغازه"
                description="متراژ مفید، عرض دهنه، طبقه و موقعیت مغازه را وارد کنید."
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="متراژ مفید (متر مربع)"
                  htmlFor="area"
                  required
                  error={errors.area?.message}
                >
                  <NumberInput id="area" allowDecimal placeholder="0" {...register("area")} />
                </Field>
                <Field
                  label="عرض دهنه (متر)"
                  htmlFor="shopFrontage"
                  required
                  error={errors.shopFrontage?.message}
                >
                  <NumberInput
                    id="shopFrontage"
                    allowDecimal
                    placeholder="0"
                    {...register("shopFrontage")}
                  />
                </Field>
                <Field label="طبقه" required error={errors.shopFloor?.message}>
                  <Controller
                    control={control}
                    name="shopFloor"
                    render={({ field }) => (
                      <RHFSelect
                        value={field.value || (SENTINEL as never)}
                        onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                        placeholder="انتخاب"
                        options={[
                          { value: SENTINEL, label: "—" },
                          ...Object.values(ShopFloor).map((v) => ({
                            value: v,
                            label: SHOP_FLOOR_LABELS[v],
                          })),
                        ]}
                      />
                    )}
                  />
                </Field>
                <Field label="موقعیت" required error={errors.shopPlacement?.message}>
                  <Controller
                    control={control}
                    name="shopPlacement"
                    render={({ field }) => (
                      <RHFSelect
                        value={field.value || (SENTINEL as never)}
                        onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                        placeholder="انتخاب"
                        options={[
                          { value: SENTINEL, label: "—" },
                          ...Object.values(ShopPlacement).map((v) => ({
                            value: v,
                            label: SHOP_PLACEMENT_LABELS[v],
                          })),
                        ]}
                      />
                    )}
                  />
                </Field>
              </div>
            </>
          ) : industrial ? (
            <>
              <SectionTitle
                title="مشخصات ملک صنعتی"
                description="متراژ سالن یا زیربنا را وارد کنید. متراژ زمین و سال ساخت اختیاری هستند."
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="متراژ سالن / زیربنا (متر مربع)"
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
                  label="متراژ زمین / محوطه (متر مربع)"
                  htmlFor="landArea"
                  error={errors.landArea?.message}
                >
                  <NumberInput
                    id="landArea"
                    allowDecimal
                    placeholder="اختیاری"
                    {...register("landArea")}
                  />
                </Field>
                <Field label="سال ساخت" error={errors.buildingAge?.message}>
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
              <Field
                label={wholeBuilding ? "متراژ کل بنا (متر مربع)" : "متراژ (متر مربع)"}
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
              {wholeBuilding ? (
                <Field
                  label="متراژ زمین / عرصه (متر مربع)"
                  htmlFor="landArea"
                  error={errors.landArea?.message}
                >
                  <NumberInput
                    id="landArea"
                    allowDecimal
                    placeholder="اختیاری"
                    {...register("landArea")}
                  />
                </Field>
              ) : null}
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

          {!land && !shop && !industrial && typeof rooms === "number" && rooms > 0 ? (
            <div className="space-y-3 rounded-lg border border-border/60 p-3">
              <div>
                <p className="text-sm font-medium">
                  نوع خواب {isSale ? null : <span className="text-destructive">*</span>}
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
