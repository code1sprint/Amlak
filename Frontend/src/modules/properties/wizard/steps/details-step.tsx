"use client";

import * as React from "react";
import { Controller, type UseFormReturn } from "react-hook-form";

import {
  ARCHITECTURE_STYLE_LABELS,
  CABINET_TYPE_LABELS,
  ELEVATOR_TYPE_LABELS,
  FACADE_MATERIAL_LABELS,
  FLOORING_TYPE_LABELS,
  PARKING_TYPE_LABELS,
  PROPERTY_CONDITION_LABELS,
  UNIT_POSITION_LABELS,
  VILLA_POSITION_LABELS,
  VILLA_STRUCTURE_TYPE_LABELS,
  allowedConditionsForPropertyType,
  isConditionAllowedForPropertyType,
  isHouseOrVilla,
  villaShowsElevator,
  villaShowsGuard,
} from "@/constants";
import {
  ArchitectureStyle,
  CabinetType,
  ElevatorType,
  FacadeMaterial,
  FlooringType,
  ParkingType,
  PropertyCondition,
  UnitPosition,
  VillaPosition,
  VillaStructureType,
} from "@/types";
import { Input } from "@/components/ui/input";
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
  const showElevator = !houseOrVilla || villaShowsElevator(villaStructureType);
  const showGuard = !houseOrVilla || villaShowsGuard(villaStructureType);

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

  return (
    <div className="space-y-6">
      {houseOrVilla ? (
        <>
          <SectionTitle title="نوع ویلا و موقعیت ملک" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="نوع ویلا / سازه"
              required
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
            <Field label="موقعیت ملک" required error={errors.villaPosition?.message}>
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
          </div>
        </>
      ) : null}

      <SectionTitle title="دیزاین داخلی و پارکینگ" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="دیزاین داخلی" required error={errors.architectureStyle?.message}>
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
        <Field label="پارکینگ" required error={errors.parkingType?.message}>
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
          <Field label="نوع آسانسور" required error={errors.elevatorType?.message}>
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
        <Field label="متریال نما" required error={errors.facadeMaterial?.message}>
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
        <Field label="کفپوش" required error={errors.flooringType?.message}>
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
        <Field label="نوع کابینت آشپزخانه" required error={errors.cabinetType?.message}>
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
        <Field label="وضعیت کلی ملک" required error={errors.propertyCondition?.message}>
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
          <Field label="موقعیت واحد" required error={errors.unitPosition?.message}>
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
                    ...Object.values(UnitPosition).map((v) => ({
                      value: v,
                      label: UNIT_POSITION_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
        ) : null}
      </div>
    </div>
  );
}
