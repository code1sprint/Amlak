"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Controller, type UseFormReturn } from "react-hook-form";
import { MapPinIcon } from "lucide-react";

import {
  BUILDING_YEAR_SPAN,
  IRAN_PROVINCE_NAMES,
  TEHRAN_DISTRICTS,
  UNITS_PER_FLOOR_OPTIONS,
  getCitiesForProvince,
  isHouseOrVilla,
  isIndustrial,
  isLand,
  isPreSaleListing,
  isShop,
  isWholeBuilding,
} from "@/constants";
import { DealType, ShopPlacement } from "@/types";
import {
  getMapZoomForLocation,
  lookupCityCenter,
  lookupProvinceCenter,
  resolveMapCenterForLocation,
} from "@/components/map/lib/iran-city-centers";
import { DEFAULT_CENTER } from "@/components/map/lib/map-config";
import { MapPlaceSearch } from "@/components/map/MapPlaceSearch";
import { geocodeCity, type PlaceSearchResult } from "@/services/property-service";
import { buildingYearOptions, toPersianDigits } from "@/lib/jalali";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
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
    getValues,
    formState: { errors },
  } = form;
  const province = watch("province");
  const city = watch("city");
  const coordinates = watch("coordinates");
  const propertyType = watch("propertyType");
  const dealType = watch("dealType");
  const shopPlacement = watch("shopPlacement");
  const unitUnassigned = watch("unitUnassigned");
  const shop = isShop(propertyType);
  const wholeBuilding = isWholeBuilding(propertyType);
  const preSale = isPreSaleListing(propertyType, dealType);
  const isQuickEntry =
    dealType === DealType.SALE ||
    dealType === DealType.RENT ||
    dealType === DealType.PRE_SALE;
  const hideBuildingDetails =
    isHouseOrVilla(propertyType) ||
    isLand(propertyType) ||
    shop ||
    isIndustrial(propertyType);
  const showMallUnit = shop && shopPlacement === ShopPlacement.MALL;
  const unitRequired =
    showMallUnit ||
    (!isQuickEntry && !hideBuildingDetails && !wholeBuilding && !(preSale && unitUnassigned));
  const showBuildingAge = !hideBuildingDetails && !preSale;

  React.useEffect(() => {
    if (!shop || showMallUnit) return;
    if (getValues("unitNumber")) {
      setValue("unitNumber", "", { shouldDirty: true });
    }
  }, [getValues, setValue, shop, showMallUnit]);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const cities = React.useMemo(
    () => getCitiesForProvince(province || ""),
    [province],
  );

  // Prefer the selected city's lat/lng — never open on province capital when
  // the city itself can be resolved (local dataset or geocode API).
  const [mapCenter, setMapCenter] = React.useState<[number, number]>(
    () =>
      lookupCityCenter(city) ??
      lookupProvinceCenter(province) ??
      DEFAULT_CENTER,
  );
  const [mapReadyCenter, setMapReadyCenter] = React.useState(
    () => Boolean(lookupCityCenter(city)),
  );

  React.useEffect(() => {
    let cancelled = false;
    const known = lookupCityCenter(city);
    if (known) {
      setMapCenter(known);
      setMapReadyCenter(true);
      return;
    }

    // Interim: province while geocoding (only if no city yet / unknown city).
    setMapCenter(lookupProvinceCenter(province) ?? DEFAULT_CENTER);
    setMapReadyCenter(false);

    if (!city?.trim()) {
      setMapReadyCenter(true);
      return;
    }

    void resolveMapCenterForLocation(city, province, geocodeCity).then(
      (center) => {
        if (cancelled) return;
        setMapCenter(center);
        setMapReadyCenter(true);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [city, province]);

  const mapZoom = getMapZoomForLocation(city);

  const clearMapPin = React.useCallback(() => {
    setValue("coordinates", undefined, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [setValue]);

  const openPicker = () => {
    setPickerOpen(true);
  };

  const handlePlaceSelect = React.useCallback(
    (result: PlaceSearchResult) => {
      setValue(
        "coordinates",
        { lat: result.lat, lng: result.lng },
        { shouldDirty: true, shouldValidate: true },
      );
      setMapCenter([result.lng, result.lat]);
      setMapReadyCenter(true);
      setPickerOpen(true);

      const currentStreet = getValues("street");
      if (!currentStreet?.trim()) {
        const shortName = result.displayName.split(",")[0]?.trim();
        if (shortName) {
          setValue("street", shortName, {
            shouldDirty: true,
            shouldValidate: true,
          });
        }
      }
    },
    [getValues, setValue],
  );

  return (
    <div className="space-y-6">
      <SectionTitle title="موقعیت جغرافیایی" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="استان" required={!isQuickEntry} error={errors.province?.message}>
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
                  clearMapPin();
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
                onChange={(v) => {
                  field.onChange(v === SENTINEL ? "" : v);
                  clearMapPin();
                }}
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
      </div>

      <SectionTitle title="آدرس و پلاک" />

      <div
        className={
          hideBuildingDetails && !showMallUnit
            ? "grid grid-cols-1 gap-4 sm:grid-cols-3"
            : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        }
      >
        <Field label="خیابان" htmlFor="street" required={!isQuickEntry} error={errors.street?.message}>
          <Input id="street" {...register("street")} />
        </Field>
        <Field label="کوچه" htmlFor="alley" required={!isQuickEntry} error={errors.alley?.message}>
          <Input id="alley" {...register("alley")} />
        </Field>
        <Field label="پلاک" htmlFor="plaque" required={!isQuickEntry} error={errors.plaque?.message}>
          <NumberInput id="plaque" {...register("plaque")} />
        </Field>
        {(!hideBuildingDetails && !wholeBuilding) || showMallUnit ? (
          <Field
            label="شماره واحد"
            htmlFor="unitNumber"
            required={unitRequired}
            error={errors.unitNumber?.message}
          >
            <NumberInput id="unitNumber" {...register("unitNumber")} />
          </Field>
        ) : null}
      </div>

      {!hideBuildingDetails ? (
        <>
          <SectionTitle title={wholeBuilding ? "جزئیات ساختمان" : "جزئیات ساختمان و واحد"} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field
              label="تعداد طبقات ساختمان"
              htmlFor="buildingFloors"
              required={!isQuickEntry}
              error={errors.buildingFloors?.message}
            >
              <NumberInput
                id="buildingFloors"
                {...register("buildingFloors")}
              />
            </Field>
            {!wholeBuilding ? (
              <>
                <Field label="واحد در هر طبقه" required={!isQuickEntry} error={errors.unitsPerFloor?.message}>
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
                <Field label="طبقه این واحد" htmlFor="floor" required={!isQuickEntry} error={errors.floor?.message}>
                  <div className="space-y-2">
                    <NumberInput id="floor" allowNegative {...register("floor")} />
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
              </>
            ) : null}
            {showBuildingAge ? (
            <Field label="سن بنا (سال ساخت)" required={!isQuickEntry} error={errors.buildingAge?.message}>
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
            ) : preSale ? (
              <div className="flex items-end">
                <p className="pb-2 text-xs text-muted-foreground">
                  برای پیش‌فروش، زمان تحویل تقریبی در مرحله اطلاعات پایه ثبت می‌شود.
                </p>
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      <SectionTitle title="آدرس کامل و نقشه" />

      <Field label="آدرس کامل" htmlFor="fullAddress" required={!isQuickEntry} error={errors.fullAddress?.message}>
        <Textarea id="fullAddress" rows={3} {...register("fullAddress")} />
      </Field>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">
            مکان روی نقشه {isQuickEntry ? null : <span className="text-destructive">*</span>}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <MapPlaceSearch
              variant="inline"
              province={province || undefined}
              city={city || undefined}
              triggerLabel="جستجوی خیابان"
              onSelect={handlePlaceSelect}
            />
            <Button
              type="button"
              variant={pickerOpen ? "secondary" : "outline"}
              size="sm"
              disabled={!pickerOpen && Boolean(city?.trim()) && !mapReadyCenter}
              onClick={() => {
                if (pickerOpen) {
                  setPickerOpen(false);
                  return;
                }
                openPicker();
              }}
            >
              <MapPinIcon />
              {pickerOpen
                ? "بستن نقشه"
                : city?.trim() && !mapReadyCenter
                  ? "در حال یافتن موقعیت شهر…"
                  : "انتخاب موقعیت"}
            </Button>
          </div>
        </div>
        {pickerOpen ? (
          <div className="h-72 w-full overflow-hidden rounded-lg border border-border/60">
            {city?.trim() && !mapReadyCenter ? (
              <div className="flex h-full w-full items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
              </div>
            ) : (
              <LocationPicker
                key={`${province ?? ""}:${city ?? ""}:${mapCenter[0]}:${mapCenter[1]}`}
                value={coordinates ?? null}
                center={mapCenter}
                zoom={mapZoom}
                onChange={(coords) =>
                  setValue("coordinates", coords, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
            )}
          </div>
        ) : null}
        {coordinates ? (
          <p className="text-xs text-muted-foreground" dir="ltr">
            {coordinates.lat.toFixed(5)}, {coordinates.lng.toFixed(5)}
          </p>
        ) : null}
        {errors.coordinates?.message ? (
          <p className="text-xs font-medium text-destructive">
            {errors.coordinates.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
