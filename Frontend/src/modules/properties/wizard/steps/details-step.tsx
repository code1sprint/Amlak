"use client";

import * as React from "react";
import { Controller, type UseFormReturn } from "react-hook-form";

import {
  ARCHITECTURE_STYLE_LABELS,
  CABINET_TYPE_LABELS,
  CONSTRUCTION_PERMIT_LABELS,
  DEED_STATUS_FORM_VALUES,
  DEED_STATUS_LABELS,
  ELEVATOR_TYPE_LABELS,
  FACADE_MATERIAL_LABELS,
  FLOORING_TYPE_LABELS,
  INDUSTRIAL_STRUCTURE_TYPE_LABELS,
  LAND_SUITABILITIES_BY_USE,
  LAND_SUITABILITY_LABELS,
  PARKING_TYPE_LABELS,
  PROPERTY_CONDITION_LABELS,
  SHOP_OCCUPANCY_LABELS,
  SHOP_TENURE_LABELS,
  UNIT_POSITION_FORM_VALUES,
  UNIT_POSITION_LABELS,
  VILLA_POSITION_LABELS,
  VILLA_STRUCTURE_TYPE_LABELS,
  allowedConditionsForPropertyType,
  deedStatusesFieldLabel,
  isConditionAllowedForPropertyType,
  isHouseOrVilla,
  isIndustrial,
  isLand,
  isShop,
  villaShowsElevator,
  villaShowsGuard,
  isPreSaleListing,
  PRE_SALE_CONTRACT_STATUS_LABELS,
  FURNISHING_LABELS,
  LEASE_DURATION_LABELS,
  PETS_ALLOWED_LABELS,
  UTILITIES_PAYER_LABELS,
  VACANCY_STATUS_LABELS,
  COMMERCIAL_RENT_SUBJECT_LABELS,
  CARDINAL_ORIENTATION_OPTIONS,
  DUAL_FRONT_ORIENTATION_OPTIONS,
  PROPERTY_ORIENTATION_LABELS,
  requiresCommercialRentSubject,
  requiresRentFurnishing,
  showsRentPets,
} from "@/constants";
import {
  ArchitectureStyle,
  CabinetType,
  CommercialRentSubject,
  ConstructionPermitType,
  DealType,
  DeedStatus,
  ElevatorType,
  FacadeMaterial,
  FlooringType,
  Furnishing,
  IndustrialStructureType,
  LandSuitability,
  LandUseType,
  LeaseDuration,
  ParkingType,
  PetsAllowed,
  PreSaleContractStatus,
  PropertyCondition,
  ShopOccupancy,
  ShopTenure,
  UnitPosition,
  UtilitiesPayer,
  VacancyStatus,
  VillaPosition,
  VillaStructureType,
} from "@/types";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { PhoneInput } from "@/components/ui/phone-input";
import type { PropertyFormValues } from "@/modules/properties/property-schema";
import {
  Field,
  RHFSelect,
  SectionTitle,
  SENTINEL,
} from "../wizard-fields";

const YES_NO_OPTIONS = [
  { value: "true", label: "دارد" },
  { value: "false", label: "ندارد" },
] as const;

export function DetailsStep({
  form,
}: {
  form: UseFormReturn<PropertyFormValues>;
}) {
  const {
    register,
    control,
    setValue,
    getValues,
    watch,
    formState: { errors },
  } = form;
  const hasElevator = watch("elevator");
  const propertyType = watch("propertyType");
  const villaStructureType = watch("villaStructureType");
  const propertyCondition = watch("propertyCondition");
  const houseOrVilla = isHouseOrVilla(propertyType);
  const land = isLand(propertyType);
  const shop = isShop(propertyType);
  const industrial = isIndustrial(propertyType);
  const dealType = watch("dealType");
  const isSale = dealType === DealType.SALE;
  const preSale = isPreSaleListing(propertyType, dealType);
  const isRent = dealType === DealType.RENT;
  const isQuickEntry = isSale || isRent || preSale;
  const showFurnishing = isRent && requiresRentFurnishing(propertyType);
  const showPets = isRent && showsRentPets(propertyType);
  const showCommercialRentSubject = isRent && requiresCommercialRentSubject(propertyType);
  const landSuitabilities = watch("landSuitabilities") ?? [];
  const landUseType = watch("landUseType");
  const hasDilapidatedBuilding = watch("hasDilapidatedBuilding");
  const deedStatuses = watch("deedStatuses") ?? [];
  const villaPosition = watch("villaPosition");
  const unitPosition = watch("unitPosition");
  const villaOrientationOptions =
    villaPosition === VillaPosition.TWO_FRONT
      ? DUAL_FRONT_ORIENTATION_OPTIONS
      : CARDINAL_ORIENTATION_OPTIONS;
  const unitOrientationOptions =
    unitPosition === UnitPosition.TWO_FRONT
      ? DUAL_FRONT_ORIENTATION_OPTIONS
      : CARDINAL_ORIENTATION_OPTIONS;
  const showElevator = !houseOrVilla || villaShowsElevator(villaStructureType);
  const showGuard = !houseOrVilla || villaShowsGuard(villaStructureType);
  const deedLabel = deedStatusesFieldLabel(propertyType);
  const allowedLandSuitabilities = React.useMemo(() => {
    if (!landUseType) return [] as LandSuitability[];
    return LAND_SUITABILITIES_BY_USE[landUseType as LandUseType] ?? [];
  }, [landUseType]);
  const showThreePhase =
    landUseType === LandUseType.COMMERCIAL || landUseType === LandUseType.MIXED;
  const showCommercialGf = landUseType === LandUseType.MIXED;
  const showParkingCount = landUseType === LandUseType.OFFICE;
  const deedOptions = [
    ...DEED_STATUS_FORM_VALUES,
    ...deedStatuses.filter((status) => !DEED_STATUS_FORM_VALUES.includes(status)),
  ];

  const conditionOptions = React.useMemo(() => {
    const allowed = allowedConditionsForPropertyType(propertyType);
    if (
      propertyCondition &&
      !allowed.includes(propertyCondition as PropertyCondition)
    ) {
      return [propertyCondition as PropertyCondition, ...allowed];
    }
    return allowed;
  }, [propertyCondition, propertyType]);

  const previousPropertyType = React.useRef(propertyType);
  React.useEffect(() => {
    if (previousPropertyType.current === propertyType) return;
    previousPropertyType.current = propertyType;
    const current = getValues("propertyCondition");
    if (current && !isConditionAllowedForPropertyType(propertyType, current)) {
      setValue("propertyCondition", "", { shouldDirty: true, shouldValidate: true });
    }
    if (isHouseOrVilla(propertyType)) {
      setValue("unitPosition", "", { shouldDirty: true });
    }
  }, [getValues, propertyType, setValue]);

  React.useEffect(() => {
    if (!houseOrVilla) return;
    if (!showElevator && getValues("elevator")) {
      setValue("elevator", false, { shouldDirty: true });
      setValue("elevatorType", "", { shouldDirty: true });
    }
    if (!showGuard && (getValues("guardName") || getValues("guardPhone"))) {
      setValue("guardName", "", { shouldDirty: true });
      setValue("guardPhone", "", { shouldDirty: true });
    }
  }, [getValues, houseOrVilla, setValue, showElevator, showGuard]);

  const toggleDeed = (status: DeedStatus) => {
    const next = deedStatuses.includes(status)
      ? deedStatuses.filter((s) => s !== status)
      : [...deedStatuses, status];
    setValue("deedStatuses", next, { shouldDirty: true, shouldValidate: true });
  };

  const toggleSuitability = (item: LandSuitability) => {
    const next = landSuitabilities.includes(item)
      ? landSuitabilities.filter((value) => value !== item)
      : [...landSuitabilities, item];
    setValue("landSuitabilities", next, { shouldDirty: true, shouldValidate: true });
  };

  React.useEffect(() => {
    if (!isRent) return;
    if (!showPets && getValues("petsAllowed")) {
      setValue("petsAllowed", "", { shouldDirty: true });
    }
  }, [getValues, isRent, setValue, showPets]);

  React.useEffect(() => {
    if (!isRent) return;
    if (!showCommercialRentSubject && getValues("commercialRentSubject")) {
      setValue("commercialRentSubject", "", { shouldDirty: true });
    }
  }, [getValues, isRent, setValue, showCommercialRentSubject]);

  React.useEffect(() => {
    if (!showCommercialRentSubject) return;
    if (!getValues("commercialRentSubject")) {
      setValue("commercialRentSubject", CommercialRentSubject.PROPERTY, {
        shouldDirty: true,
      });
    }
  }, [getValues, setValue, showCommercialRentSubject]);

  const rentTermsSection = isRent ? (
    <div className="space-y-4 rounded-lg border border-border/60 p-4">
      <SectionTitle
        title="شرایط اجاره"
        description={
          shop
            ? "وضعیت تخلیه برای قرارداد رهن و اجاره (جدا از وضعیت کسب مغازه)."
            : "وضعیت تخلیه، مدت قرارداد و در صورت نیاز وضعیت مبله."
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="وضعیت تخلیه" required error={errors.vacancyStatus?.message}>
          <Controller
            control={control}
            name="vacancyStatus"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(VacancyStatus).map((v) => ({
                    value: v,
                    label: VACANCY_STATUS_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="مدت قرارداد" error={errors.leaseDuration?.message}>
          <Controller
            control={control}
            name="leaseDuration"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(LeaseDuration).map((v) => ({
                    value: v,
                    label: LEASE_DURATION_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
        {showFurnishing ? (
          <Field label="مبله" error={errors.furnishing?.message}>
            <Controller
              control={control}
              name="furnishing"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(Furnishing).map((v) => ({
                      value: v,
                      label: FURNISHING_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
        ) : null}
        {showCommercialRentSubject ? (
          <Field
            label="موضوع اجاره"
            error={errors.commercialRentSubject?.message}
          >
            <Controller
              control={control}
              name="commercialRentSubject"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(CommercialRentSubject).map((v) => ({
                      value: v,
                      label: COMMERCIAL_RENT_SUBJECT_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
        ) : null}
        {showCommercialRentSubject && shop ? (
          <p className="text-xs text-muted-foreground sm:col-span-2">
            جدا از «نوع حق» فایل فروش است؛ اینجا مشخص می‌کنید ملک اجاره می‌شود یا سرقفلی.
          </p>
        ) : null}
        {showPets ? (
          <Field label="حیوان خانگی" error={errors.petsAllowed?.message}>
            <Controller
              control={control}
              name="petsAllowed"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(PetsAllowed).map((v) => ({
                      value: v,
                      label: PETS_ALLOWED_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
        ) : null}
        <Field label="پرداخت‌کننده قبوض" error={errors.utilitiesPayer?.message}>
          <Controller
            control={control}
            name="utilitiesPayer"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(UtilitiesPayer).map((v) => ({
                    value: v,
                    label: UTILITIES_PAYER_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
      </div>
    </div>
  ) : null;

  if (land) {
    return (
      <div className="space-y-6">
        <SectionTitle
          title="وضعیت ملک"
          description="برای زمین شهری، بنای کلنگی و فایل قابل معاوضه."
        />
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <Controller
              control={control}
              name="hasDilapidatedBuilding"
              render={({ field }) => (
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) => {
                    field.onChange(Boolean(checked));
                    if (!checked) {
                      setValue("existingBuildingArea", undefined, { shouldDirty: true });
                    }
                  }}
                />
              )}
            />
            <span>دارای بنای کلنگی</span>
          </label>
          {hasDilapidatedBuilding ? (
            <Field
              label="متراژ بنای موجود (متر)"
              htmlFor="existingBuildingArea"
              required
              error={errors.existingBuildingArea?.message}
              className="max-w-md"
            >
              <NumberInput
                id="existingBuildingArea"
                allowDecimal
                placeholder="0"
                {...register("existingBuildingArea")}
              />
            </Field>
          ) : null}
          <label className="flex items-center gap-2 text-sm">
            <Controller
              control={control}
              name="exchangeable"
              render={({ field }) => (
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                />
              )}
            />
            <span>قابل معاوضه</span>
          </label>
        </div>

        <Field
          label="طبقات مجاز ساخت"
          htmlFor="allowedFloors"
          required
          error={errors.allowedFloors?.message}
          className="max-w-md"
        >
          <NumberInput
            id="allowedFloors"
            placeholder="0"
            {...register("allowedFloors")}
          />
        </Field>

        <div className="space-y-2">
          <p className="text-sm font-medium">
            مناسب برای {isQuickEntry ? null : <span className="text-destructive">*</span>}
          </p>
          {!landUseType ? (
            <p className="text-xs text-muted-foreground">
              ابتدا در مرحله اول، کاربری طبق طرح را انتخاب کنید.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {allowedLandSuitabilities.map((item) => (
                <label key={item} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={landSuitabilities.includes(item)}
                    onCheckedChange={() => toggleSuitability(item)}
                  />
                  <span>{LAND_SUITABILITY_LABELS[item]}</span>
                </label>
              ))}
            </div>
          )}
          {errors.landSuitabilities?.message ? (
            <p className="text-xs font-medium text-destructive">
              {errors.landSuitabilities.message}
            </p>
          ) : null}
        </div>

        {showThreePhase || showCommercialGf || showParkingCount ? (
          <div className="space-y-3">
            {showThreePhase ? (
              <label className="flex items-center gap-2 text-sm">
                <Controller
                  control={control}
                  name="hasThreePhasePower"
                  render={({ field }) => (
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    />
                  )}
                />
                <span>برق سه‌فاز</span>
              </label>
            ) : null}
            {showCommercialGf ? (
              <label className="flex items-center gap-2 text-sm">
                <Controller
                  control={control}
                  name="commercialGroundFloor"
                  render={({ field }) => (
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    />
                  )}
                />
                <span>همکف تجاری</span>
              </label>
            ) : null}
            {showParkingCount ? (
              <Field
                label="تعداد پارکینگ مورد نیاز"
                htmlFor="requiredParkingCount"
                error={errors.requiredParkingCount?.message}
                className="max-w-md"
              >
                <NumberInput
                  id="requiredParkingCount"
                  placeholder="0"
                  {...register("requiredParkingCount")}
                />
              </Field>
            ) : null}
          </div>
        ) : null}

        <Field
          label="وضعیت مجوز ساخت (پروانه)"
          required={!isQuickEntry}
          error={errors.constructionPermit?.message}
          className="max-w-md"
        >
          <Controller
            control={control}
            name="constructionPermit"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(ConstructionPermitType).map((v) => ({
                    value: v,
                    label: CONSTRUCTION_PERMIT_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
      </div>
    );
  }

  if (shop) {
    return (
      <div className="space-y-6">
        {rentTermsSection}
        <SectionTitle
          title="اطلاعات تکمیلی مغازه"
          description="نما، کف، نوع حق، وضعیت کسب و وضعیت سند / مدرک."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="متریال نما" required={!isQuickEntry} error={errors.facadeMaterial?.message}>
            <Controller
              control={control}
              name="facadeMaterial"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(FacadeMaterial).map((v) => ({
                      value: v,
                      label: FACADE_MATERIAL_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
          <Field label="کفپوش" required={!isQuickEntry} error={errors.flooringType?.message}>
            <Controller
              control={control}
              name="flooringType"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(FlooringType).map((v) => ({
                      value: v,
                      label: FLOORING_TYPE_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
          <Field label="نوع حق" required={!isQuickEntry} error={errors.shopTenure?.message}>
            <Controller
              control={control}
              name="shopTenure"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(ShopTenure).map((v) => ({
                      value: v,
                      label: SHOP_TENURE_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
          <Field label="وضعیت کسب" required={!isQuickEntry} error={errors.shopOccupancy?.message}>
            <Controller
              control={control}
              name="shopOccupancy"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(ShopOccupancy).map((v) => ({
                      value: v,
                      label: SHOP_OCCUPANCY_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
          <div className="space-y-2">
            <p className="text-sm font-medium">
              {deedLabel} {isQuickEntry ? null : <span className="text-destructive">*</span>}
            </p>
            <div className="grid grid-cols-1 gap-2">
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
        </div>
      </div>
    );
  }

  if (industrial) {
    const hasThreePhase = watch("hasThreePhasePower");
    return (
      <div className="space-y-6">
        {rentTermsSection}
        <SectionTitle
          title="مشخصات فنی صنعتی"
          description="نوع سازه صنعتی، ارتفاع سقف و مشخصات برق را وارد کنید."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="نوع سازه صنعتی"
            required={!isQuickEntry}
            error={errors.industrialStructureType?.message}
          >
            <Controller
              control={control}
              name="industrialStructureType"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(IndustrialStructureType).map((v) => ({
                      value: v,
                      label: INDUSTRIAL_STRUCTURE_TYPE_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
          <Field
            label="ارتفاع سقف / تاج (متر)"
            htmlFor="ceilingHeight"
            error={errors.ceilingHeight?.message}
          >
            <NumberInput
              id="ceilingHeight"
              allowDecimal
              placeholder="اختیاری"
              {...register("ceilingHeight")}
            />
          </Field>
          <Field
            label="برق سه‌فاز"
            error={errors.hasThreePhasePower?.message}
          >
            <Controller
              control={control}
              name="hasThreePhasePower"
              render={({ field }) => (
                <RHFSelect
                  value={field.value ? "true" : "false"}
                  onChange={(v) => {
                    const enabled = v === "true";
                    field.onChange(enabled);
                    if (!enabled) {
                      setValue("powerAmperage", undefined, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }
                  }}
                  placeholder="انتخاب"
                  options={[...YES_NO_OPTIONS]}
                />
              )}
            />
          </Field>
          {hasThreePhase ? (
            <Field
              label="آمپر برق"
              htmlFor="powerAmperage"
              error={errors.powerAmperage?.message}
            >
              <NumberInput
                id="powerAmperage"
                placeholder="مثلاً ۱۰۰"
                {...register("powerAmperage")}
              />
            </Field>
          ) : null}
        </div>

        <SectionTitle title="وضعیت ملک، پارکینگ و نگهبانی" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="وضعیت کلی ملک"
            required={!isQuickEntry}
            error={errors.propertyCondition?.message}
          >
            <Controller
              control={control}
              name="propertyCondition"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...conditionOptions.map((v) => ({
                      value: v,
                      label: PROPERTY_CONDITION_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
          <Field
            label="پارکینگ / محوطه پارک"
            required={!isQuickEntry}
            error={errors.parkingType?.message}
          >
            <Controller
              control={control}
              name="parkingType"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => {
                    const next = v === SENTINEL ? "" : v;
                    field.onChange(next);
                    setValue(
                      "parking",
                      Boolean(next && next !== ParkingType.NONE),
                      { shouldDirty: true },
                    );
                  }}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(ParkingType).map((v) => ({
                      value: v,
                      label: PARKING_TYPE_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
          <Field label="نام نگهبان" htmlFor="guardName" error={errors.guardName?.message}>
            <Input id="guardName" {...register("guardName")} />
          </Field>
          <Field
            label="شماره تماس نگهبان"
            htmlFor="guardPhone"
            error={errors.guardPhone?.message}
          >
            <Controller
              control={control}
              name="guardPhone"
              render={({ field }) => (
                <PhoneInput
                  id="guardPhone"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  name={field.name}
                />
              )}
            />
          </Field>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {rentTermsSection}
      {houseOrVilla ? (
        <>
          <SectionTitle title="نوع ویلا و موقعیت ملک" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="نوع ویلا / سازه"
              required={!isQuickEntry}
              error={errors.villaStructureType?.message}
            >
              <Controller
                control={control}
                name="villaStructureType"
                render={({ field }) => (
                  <RHFSelect
                    value={field.value || (SENTINEL as never)}
                    onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                    placeholder="انتخاب"
                    options={[
                      { value: SENTINEL, label: "—" },
                      ...Object.values(VillaStructureType).map((v) => ({
                        value: v,
                        label: VILLA_STRUCTURE_TYPE_LABELS[v],
                      })),
                    ]}
                  />
                )}
              />
            </Field>
            <Field label="موقعیت ملک" required={!isQuickEntry} error={errors.villaPosition?.message}>
              <Controller
                control={control}
                name="villaPosition"
                render={({ field }) => (
                  <RHFSelect
                    value={field.value || (SENTINEL as never)}
                    onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                    placeholder="انتخاب"
                    options={[
                      { value: SENTINEL, label: "—" },
                      ...Object.values(VillaPosition).map((v) => ({
                        value: v,
                        label: VILLA_POSITION_LABELS[v],
                      })),
                    ]}
                  />
                )}
              />
            </Field>
            <Field
              label="جهت ملک"
              required={villaPosition === VillaPosition.TWO_FRONT}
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
                      ...villaOrientationOptions.map((v) => ({
                        value: v,
                        label: PROPERTY_ORIENTATION_LABELS[v],
                      })),
                    ]}
                  />
                )}
              />
            </Field>
          </div>
        </>
      ) : null}

      <SectionTitle title="دیزاین داخلی و پارکینگ" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="دیزاین داخلی" required={!isQuickEntry} error={errors.architectureStyle?.message}>
          <Controller
            control={control}
            name="architectureStyle"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(ArchitectureStyle).map((v) => ({
                    value: v,
                    label: ARCHITECTURE_STYLE_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="پارکینگ" required={!isQuickEntry} error={errors.parkingType?.message}>
          <Controller
            control={control}
            name="parkingType"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => {
                  const next = v === SENTINEL ? "" : v;
                  field.onChange(next);
                  setValue(
                    "parking",
                    Boolean(next && next !== ParkingType.NONE),
                    { shouldDirty: true },
                  );
                }}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(ParkingType).map((v) => ({
                    value: v,
                    label: PARKING_TYPE_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="انباری" error={errors.warehouse?.message}>
          <Controller
            control={control}
            name="warehouse"
            render={({ field }) => (
              <RHFSelect
                value={field.value ? "true" : "false"}
                onChange={(v) => field.onChange(v === "true")}
                placeholder="انتخاب"
                options={[...YES_NO_OPTIONS]}
              />
            )}
          />
        </Field>
        {showElevator ? (
          <Field label="آسانسور" error={errors.elevator?.message}>
            <Controller
              control={control}
              name="elevator"
              render={({ field }) => (
                <RHFSelect
                  value={field.value ? "true" : "false"}
                  onChange={(v) => {
                    const next = v === "true";
                    field.onChange(next);
                    if (!next) {
                      setValue("elevatorType", "", { shouldDirty: true, shouldValidate: true });
                    }
                  }}
                  placeholder="انتخاب"
                  options={[...YES_NO_OPTIONS]}
                />
              )}
            />
          </Field>
        ) : null}
        {showElevator && hasElevator ? (
          <Field label="نوع آسانسور" required={!isQuickEntry} error={errors.elevatorType?.message}>
            <Controller
              control={control}
              name="elevatorType"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(ElevatorType).map((v) => ({
                      value: v,
                      label: ELEVATOR_TYPE_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
        ) : null}
      </div>

      <SectionTitle title="نما، کفپوش و کابینت" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="متریال نما" required={!isQuickEntry} error={errors.facadeMaterial?.message}>
          <Controller
            control={control}
            name="facadeMaterial"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(FacadeMaterial).map((v) => ({
                    value: v,
                    label: FACADE_MATERIAL_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="کفپوش" required={!isQuickEntry} error={errors.flooringType?.message}>
          <Controller
            control={control}
            name="flooringType"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(FlooringType).map((v) => ({
                    value: v,
                    label: FLOORING_TYPE_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="نوع کابینت آشپزخانه" required={!isQuickEntry} error={errors.cabinetType?.message}>
          <Controller
            control={control}
            name="cabinetType"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(CabinetType).map((v) => ({
                    value: v,
                    label: CABINET_TYPE_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
      </div>

      <SectionTitle
        title={
          houseOrVilla && !showGuard
            ? "وضعیت کلی ملک"
            : "اطلاعات نگهبان و موقعیت ملک"
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {showGuard ? (
          <>
            <Field label="نام نگهبان" htmlFor="guardName" error={errors.guardName?.message}>
              <Input id="guardName" {...register("guardName")} />
            </Field>
            <Field
              label="شماره تماس نگهبان"
              htmlFor="guardPhone"
              error={errors.guardPhone?.message}
            >
              <Controller
                control={control}
                name="guardPhone"
                render={({ field }) => (
                  <PhoneInput
                    id="guardPhone"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                  />
                )}
              />
            </Field>
          </>
        ) : null}
        <Field label="وضعیت کلی ملک" required={!isQuickEntry} error={errors.propertyCondition?.message}>
          <Controller
            control={control}
            name="propertyCondition"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                    options={[
                      { value: SENTINEL, label: "—" },
                      ...conditionOptions.map((v) => ({
                        value: v,
                        label: PROPERTY_CONDITION_LABELS[v],
                      })),
                    ]}
              />
            )}
          />
        </Field>
        {!houseOrVilla ? (
          <>
            <Field label="موقعیت واحد" required={!isQuickEntry} error={errors.unitPosition?.message}>
              <Controller
                control={control}
                name="unitPosition"
                render={({ field }) => (
                  <RHFSelect
                    value={field.value || (SENTINEL as never)}
                    onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                    placeholder="انتخاب"
                    options={[
                      { value: SENTINEL, label: "—" },
                      ...UNIT_POSITION_FORM_VALUES.map((v) => ({
                        value: v,
                        label: UNIT_POSITION_LABELS[v],
                      })),
                    ]}
                  />
                )}
              />
            </Field>
            <Field
              label="جهت ملک"
              required={unitPosition === UnitPosition.TWO_FRONT}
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
                      ...unitOrientationOptions.map((v) => ({
                        value: v,
                        label: PROPERTY_ORIENTATION_LABELS[v],
                      })),
                    ]}
                  />
                )}
              />
            </Field>
          </>
        ) : null}
      </div>

      {preSale ? (
        <div className="space-y-4 rounded-lg border border-border/60 p-4">
          <SectionTitle
            title="قرارداد و مجوز پیش‌فروش"
            description="وضعیت قرارداد و پروانه ساخت پروژه."
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="وضعیت قرارداد پیش‌فروش"
              error={errors.preSaleContractStatus?.message}
            >
              <Controller
                control={control}
                name="preSaleContractStatus"
                render={({ field }) => (
                  <RHFSelect
                    value={field.value || (SENTINEL as never)}
                    onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                    placeholder="انتخاب"
                    options={[
                      { value: SENTINEL, label: "—" },
                      ...Object.values(PreSaleContractStatus).map((v) => ({
                        value: v,
                        label: PRE_SALE_CONTRACT_STATUS_LABELS[v],
                      })),
                    ]}
                  />
                )}
              />
            </Field>
            <Field
              label="پروانه ساخت دارد؟"
              error={errors.hasBuildingPermit?.message}
            >
              <Controller
                control={control}
                name="hasBuildingPermit"
                render={({ field }) => (
                  <RHFSelect
                    value={
                      field.value === undefined || field.value === null
                        ? (SENTINEL as never)
                        : field.value
                          ? "true"
                          : "false"
                    }
                    onChange={(v) => {
                      if (v === SENTINEL) field.onChange(undefined);
                      else field.onChange(v === "true");
                    }}
                    placeholder="انتخاب"
                    options={[
                      { value: SENTINEL, label: "—" },
                      { value: "true", label: "بله" },
                      { value: "false", label: "خیر" },
                    ]}
                  />
                )}
              />
            </Field>
          </div>
        </div>
      ) : null}
    </div>
  );
}
