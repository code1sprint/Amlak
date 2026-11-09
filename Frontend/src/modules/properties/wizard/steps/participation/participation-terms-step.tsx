"use client";

import { Controller, type UseFormReturn } from "react-hook-form";

import {
  GIFT_SUITE_LABELS,
  PARTICIPATION_CONTRACT_LABELS,
  PERMIT_STATUS_LABELS,
  PROPERTY_STATUS_LABELS,
} from "@/constants";
import {
  GiftSuiteStatus,
  ParticipationContractType,
  PermitStatus,
  PropertyStatus,
  type User,
} from "@/types";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { Textarea } from "@/components/ui/textarea";
import {
  PROPERTY_STATUS_VALUES,
  type PropertyFormValues,
} from "@/modules/properties/property-schema";
import { TeamCollaboratorsField } from "../../team-collaborators-field";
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
        <Field label="وضعیت مجوز" required error={pErrors?.permitStatus?.message}>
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
        <Field label="تعداد طبقات مجاز" htmlFor="allowedFloors" error={pErrors?.allowedFloors?.message}>
          <NumberInput
            id="allowedFloors"
            placeholder="اختیاری"
            {...register("participation.allowedFloors")}
          />
        </Field>
        <Field label="تراکم مجاز (%)" htmlFor="allowedDensity" error={pErrors?.allowedDensity?.message}>
          <NumberInput
            id="allowedDensity"
            allowDecimal
            placeholder="اختیاری"
            {...register("participation.allowedDensity")}
          />
        </Field>
        <Field label="سطح اشغال (%)" htmlFor="occupancyRatio" error={pErrors?.occupancyRatio?.message}>
          <NumberInput
            id="occupancyRatio"
            allowDecimal
            placeholder="اختیاری"
            {...register("participation.occupancyRatio")}
          />
        </Field>
        <Field label="تعداد واحد قابل ساخت" htmlFor="buildableUnits" error={pErrors?.buildableUnits?.message}>
          <NumberInput
            id="buildableUnits"
            placeholder="اختیاری"
            {...register("participation.buildableUnits")}
          />
        </Field>
        <Field label="متراژ تقریبی مفید کل" htmlFor="approxUsefulArea" error={pErrors?.approxUsefulArea?.message}>
          <NumberInput
            id="approxUsefulArea"
            allowDecimal
            placeholder="اختیاری"
            {...register("participation.approxUsefulArea")}
          />
        </Field>
      </div>

      <SectionTitle title="سهم‌بندی مشارکت" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="درصد سهم مالکین" htmlFor="ownersSharePercent" required error={pErrors?.ownersSharePercent?.message}>
          <NumberInput
            id="ownersSharePercent"
            allowDecimal
            placeholder="مثلاً ۶۰"
            {...register("participation.ownersSharePercent")}
          />
        </Field>
        <Field label="درصد سهم سازنده" htmlFor="builderSharePercent" required error={pErrors?.builderSharePercent?.message}>
          <NumberInput
            id="builderSharePercent"
            allowDecimal
            placeholder="مثلاً ۴۰"
            {...register("participation.builderSharePercent")}
          />
        </Field>
        <Field label="مبلغ بلاعوض کل پروژه" htmlFor="totalBlaavaz" error={pErrors?.totalBlaavaz?.message}>
          <NumberInput
            id="totalBlaavaz"
            placeholder="اختیاری (در صورت وجود)"
            {...register("participation.totalBlaavaz")}
          />
        </Field>
        <Field label="متمم ارزش‌گذاری پروژه" htmlFor="valuationAddendum" error={pErrors?.valuationAddendum?.message}>
          <Input
            id="valuationAddendum"
            placeholder="اختیاری"
            {...register("participation.valuationAddendum")}
          />
        </Field>
      </div>

      <SectionTitle title="درخواست‌های مالکین از سازنده" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="زمان تعیین ساخت / پیشنهاد" htmlFor="buildProposalTime" error={pErrors?.buildProposalTime?.message}>
          <Input
            id="buildProposalTime"
            placeholder="اختیاری"
            {...register("participation.buildProposalTime")}
          />
        </Field>
        <Field label="مبلغ متریال مورد انتظار" htmlFor="expectedMaterialCost" error={pErrors?.expectedMaterialCost?.message}>
          <NumberInput
            id="expectedMaterialCost"
            placeholder="اختیاری"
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
  consultants,
  currentUserId,
  canFullManage = true,
}: {
  form: UseFormReturn<PropertyFormValues>;
  consultants: User[];
  currentUserId?: string;
  canFullManage?: boolean;
}) {
  const {
    register,
    control,
    watch,
    setValue,
    formState: { errors },
  } = form;
  const giftSuite = watch("participation.giftSuite");

  return (
    <div className="space-y-6">
      <SectionTitle title="همکاران فایل" />
      <TeamCollaboratorsField
        form={form}
        consultants={consultants}
        currentUserId={currentUserId}
        canFullManage={canFullManage}
      />

      <SectionTitle title="توضیحات اختصاصی مشاور" />
      <Field
        label="توضیحات"
        htmlFor="consultantNotes"
        error={errors.participation?.consultantNotes?.message}
      >
        <Textarea
          id="consultantNotes"
          rows={4}
          placeholder="اختیاری"
          {...register("participation.consultantNotes")}
        />
      </Field>

      <SectionTitle
        title="مدارک و ضمائم"
        description="لینک یا شناسه مدارک را به‌صورت متن وارد کنید (آپلود واقعی در نسخه بعدی)."
      />
      <Field
        label="مدارک (هر خط یک مورد)"
        htmlFor="documents"
        error={errors.participation?.documents?.message}
      >
        <Textarea
          id="documents"
          rows={3}
          placeholder="اختیاری - مثلاً سند ملک&#10;دستور نقشه"
          value={(watch("participation.documents") ?? []).join("\n")}
          onChange={(e) =>
            setValue(
              "participation.documents",
              e.target.value
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
              { shouldDirty: true, shouldValidate: true },
            )
          }
        />
      </Field>

      <SectionTitle title="وضعیت فایل" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="وضعیت" required error={errors.status?.message}>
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
                    v === PropertyStatus.DRAFT,
                ).map((v) => ({
                  value: v as PropertyStatus,
                  label: PROPERTY_STATUS_LABELS[v as PropertyStatus],
                }))}
              />
            )}
          />
        </Field>
        <div className="space-y-2">
          <p className="text-sm font-medium">
            سوئیت هدیه{" "}
            <span className="text-xs font-normal text-muted-foreground">
              (اختیاری)
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            {Object.values(GiftSuiteStatus).map((v) => (
              <ChoiceButton
                key={v}
                selected={giftSuite === v}
                onClick={() =>
                  setValue("participation.giftSuite", v, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              >
                {GIFT_SUITE_LABELS[v]}
              </ChoiceButton>
            ))}
          </div>
          {errors.participation?.giftSuite?.message ? (
            <p className="text-xs font-medium text-destructive">
              {errors.participation.giftSuite.message}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
