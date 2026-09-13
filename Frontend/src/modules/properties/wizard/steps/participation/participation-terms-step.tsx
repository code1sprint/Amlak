"use client";

import { Controller, type UseFormReturn } from "react-hook-form";

import {
  GIFT_SUITE_LABELS,
  PARTICIPATION_CONTRACT_LABELS,
  PERMIT_STATUS_LABELS,
  PROPERTY_STATUS_LABELS,
  FILE_OWNERSHIP_LABELS,
} from "@/constants";
import {
  FileOwnership,
  GiftSuiteStatus,
  ParticipationContractType,
  PermitStatus,
  PropertyStatus,
} from "@/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  PROPERTY_STATUS_VALUES,
  type PropertyFormValues,
} from "@/modules/properties/property-schema";
import {
  ChoiceButton,
  Field,
  RHFSelect,
  SectionTitle,
  SENTINEL,
} from "../../wizard-fields";

export function ParticipationTermsStep({
  form,
}: {
  form: UseFormReturn<PropertyFormValues>;
}) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const pErrors = errors.participation;

  return (
    <div className="space-y-6">
      <SectionTitle title="اطلاعات مشارکت" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="وضعیت مجوز" error={pErrors?.permitStatus?.message}>
          <Controller
            control={control}
            name="participation.permitStatus"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(PermitStatus).map((v) => ({
                    value: v,
                    label: PERMIT_STATUS_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="تعداد طبقات مجاز" htmlFor="allowedFloors">
          <Input
            id="allowedFloors"
            type="number"
            min={0}
            {...register("participation.allowedFloors")}
          />
        </Field>
        <Field label="تراکم مجاز (%)" htmlFor="allowedDensity">
          <Input
            id="allowedDensity"
            type="number"
            min={0}
            {...register("participation.allowedDensity")}
          />
        </Field>
        <Field label="سطح اشغال (%)" htmlFor="occupancyRatio">
          <Input
            id="occupancyRatio"
            type="number"
            min={0}
            {...register("participation.occupancyRatio")}
          />
        </Field>
        <Field label="تعداد واحد قابل ساخت" htmlFor="buildableUnits">
          <Input
            id="buildableUnits"
            type="number"
            min={0}
            {...register("participation.buildableUnits")}
          />
        </Field>
        <Field label="متراژ تقریبی مفید کل" htmlFor="approxUsefulArea">
          <Input
            id="approxUsefulArea"
            type="number"
            min={0}
            {...register("participation.approxUsefulArea")}
          />
        </Field>
      </div>

      <SectionTitle title="سهم‌بندی مشارکت" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="درصد سهم مالکین" htmlFor="ownersSharePercent">
          <Input
            id="ownersSharePercent"
            type="number"
            min={0}
            max={100}
            {...register("participation.ownersSharePercent")}
          />
        </Field>
        <Field label="درصد سهم سازنده" htmlFor="builderSharePercent">
          <Input
            id="builderSharePercent"
            type="number"
            min={0}
            max={100}
            {...register("participation.builderSharePercent")}
          />
        </Field>
        <Field label="مبلغ بلاعوض کل پروژه" htmlFor="totalBlaavaz">
          <Input
            id="totalBlaavaz"
            type="number"
            min={0}
            {...register("participation.totalBlaavaz")}
          />
        </Field>
        <Field label="متمم ارزش‌گذاری پروژه" htmlFor="valuationAddendum">
          <Input
            id="valuationAddendum"
            {...register("participation.valuationAddendum")}
          />
        </Field>
      </div>

      <SectionTitle title="درخواست‌های مالکین از سازنده" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="زمان تعیین ساخت / پیشنهاد" htmlFor="buildProposalTime">
          <Input
            id="buildProposalTime"
            {...register("participation.buildProposalTime")}
          />
        </Field>
        <Field label="مبلغ متریال مورد انتظار" htmlFor="expectedMaterialCost">
          <Input
            id="expectedMaterialCost"
            type="number"
            min={0}
            {...register("participation.expectedMaterialCost")}
          />
        </Field>
        <Field label="نوع قرارداد پیشنهادی" error={pErrors?.proposedContractType?.message}>
          <Controller
            control={control}
            name="participation.proposedContractType"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (SENTINEL as never)}
                onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                placeholder="انتخاب"
                options={[
                  { value: SENTINEL, label: "—" },
                  ...Object.values(ParticipationContractType).map((v) => ({
                    value: v,
                    label: PARTICIPATION_CONTRACT_LABELS[v],
                  })),
                ]}
              />
            )}
          />
        </Field>
      </div>
    </div>
  );
}

export function ParticipationFinalizeStep({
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
  const fileOwnership = watch("fileOwnership");
  const isConfidential = watch("isConfidential");
  const giftSuite = watch("participation.giftSuite");

  const selectFileOwnership = (v: FileOwnership) => {
    setValue("fileOwnership", v, { shouldDirty: true });
    if (v === FileOwnership.AGENCY) {
      setValue("isConfidential", false, { shouldDirty: true });
      setValue("followerIds", [], { shouldDirty: true });
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle title="نوع فایل در سیستم" />
      <div className="flex flex-col gap-2 sm:flex-row">
        {Object.values(FileOwnership).map((v) => {
          const blocked = v === FileOwnership.AGENCY && isConfidential;
          return (
            <ChoiceButton
              key={v}
              selected={fileOwnership === v}
              onClick={() => {
                if (blocked) return;
                selectFileOwnership(v);
              }}
              className={
                blocked
                  ? "pointer-events-none text-right opacity-50"
                  : "text-right"
              }
            >
              {FILE_OWNERSHIP_LABELS[v]}
            </ChoiceButton>
          );
        })}
      </div>
      {isConfidential ? (
        <p className="text-xs text-muted-foreground">
          فایل محرمانه فقط به‌صورت شخصی (مشاور) ثبت می‌شود.
        </p>
      ) : null}

      <SectionTitle title="توضیحات اختصاصی مشاور" />
      <Field
        label="توضیحات"
        htmlFor="consultantNotes"
        error={errors.participation?.consultantNotes?.message}
      >
        <Textarea
          id="consultantNotes"
          rows={4}
          {...register("participation.consultantNotes")}
        />
      </Field>

      <SectionTitle
        title="مدارک و ضمائم"
        description="لینک یا شناسه مدارک را به‌صورت متن وارد کنید (آپلود واقعی در نسخه بعدی)."
      />
      <Field label="مدارک (هر خط یک مورد)" htmlFor="documents">
        <Textarea
          id="documents"
          rows={3}
          placeholder="مثلاً سند ملک&#10;پروانه ساخت"
          value={(watch("participation.documents") ?? []).join("\n")}
          onChange={(e) =>
            setValue(
              "participation.documents",
              e.target.value
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
              { shouldDirty: true },
            )
          }
        />
      </Field>

      <SectionTitle title="وضعیت فایل" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="وضعیت" error={errors.status?.message}>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <RHFSelect
                value={field.value}
                onChange={field.onChange}
                options={PROPERTY_STATUS_VALUES.filter(
                  (v) =>
                    v === PropertyStatus.AVAILABLE ||
                    v === PropertyStatus.ARCHIVED,
                ).map((v) => ({
                  value: v as PropertyStatus,
                  label: PROPERTY_STATUS_LABELS[v as PropertyStatus],
                }))}
              />
            )}
          />
        </Field>
        <div className="space-y-2">
          <p className="text-sm font-medium">سوئیت هدیه</p>
          <div className="flex flex-wrap gap-2">
            {Object.values(GiftSuiteStatus).map((v) => (
              <ChoiceButton
                key={v}
                selected={giftSuite === v}
                onClick={() =>
                  setValue("participation.giftSuite", v, { shouldDirty: true })
                }
              >
                {GIFT_SUITE_LABELS[v]}
              </ChoiceButton>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
