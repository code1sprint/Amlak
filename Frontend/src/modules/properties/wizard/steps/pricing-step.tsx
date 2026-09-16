"use client";

import { Controller, type Path, type UseFormReturn } from "react-hook-form";

import { DealType } from "@/types";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { blockNonNumericKey } from "@/components/ui/number-input";
import type { PropertyFormValues } from "@/modules/properties/property-schema";
import { Field, SectionTitle } from "../wizard-fields";
import { toLatinDigits } from "@/utils/phone";

type MoneyFieldName = Extract<
  Path<PropertyFormValues>,
  "price" | "pricePerMeter" | "mortgage" | "rent"
>;

/** Parse a grouped money string into a non-negative integer (or undefined). */
function parseMoneyInput(raw: string): number | undefined {
  const digits = toLatinDigits(raw).replace(/\D/g, "");
  if (!digits) return undefined;
  const n = Number(digits);
  return Number.isFinite(n) ? n : undefined;
}

/** Format a number with thousand separators (e.g. 1,250,000). */
function formatMoneyInput(value: number | undefined | null): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "";
  return Math.trunc(value).toLocaleString("en-US");
}

function MoneyInput({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string;
  value: number | undefined | null;
  onChange: (next: number | undefined) => void;
  disabled?: boolean;
}) {
  return (
    <Input
      id={id}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      disabled={disabled}
      value={formatMoneyInput(value)}
      onKeyDown={(e) => blockNonNumericKey(e)}
      onChange={(e) => onChange(parseMoneyInput(e.target.value))}
    />
  );
}

/** Resolve area as a positive number, or undefined when empty / zero. */
function resolveArea(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return n;
}

export function PricingStep({
  form,
}: {
  form: UseFormReturn<PropertyFormValues>;
}) {
  const {
    control,
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;
  const dealType = watch("dealType");
  const priceNegotiable = watch("priceNegotiable");
  const area = resolveArea(watch("area"));
  const isRent = dealType === DealType.RENT;

  /** Keep price ↔ pricePerMeter in sync from area when either money field changes. */
  const syncFromPricePerMeter = (next: number | undefined) => {
    if (area === undefined || next === undefined) return;
    setValue("price", Math.round(area * next), {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const syncFromPrice = (next: number | undefined) => {
    if (area === undefined || next === undefined) return;
    setValue("pricePerMeter", Math.round(next / area), {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const moneyField = (
    name: MoneyFieldName,
    id: string,
    disabled?: boolean,
  ) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <MoneyInput
          id={id}
          value={field.value as number | undefined}
          onChange={(next) => {
            field.onChange(next);
            if (name === "pricePerMeter") syncFromPricePerMeter(next);
            else if (name === "price") syncFromPrice(next);
          }}
          disabled={disabled}
        />
      )}
    />
  );

  return (
    <div className="space-y-6">
      {isRent ? (
        <>
          <SectionTitle title="رهن و اجاره" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="رهن (تومان)" htmlFor="mortgage" required error={errors.mortgage?.message}>
              {moneyField("mortgage", "mortgage")}
            </Field>
            <Field label="اجاره ماهانه (تومان)" htmlFor="rent" required error={errors.rent?.message}>
              {moneyField("rent", "rent")}
            </Field>
          </div>
        </>
      ) : (
        <>
          <SectionTitle title="قیمت فروش" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="قیمت هر متر (تومان)"
              htmlFor="pricePerMeter"
              required={!priceNegotiable}
              error={errors.pricePerMeter?.message}
            >
              {moneyField("pricePerMeter", "pricePerMeter", priceNegotiable)}
            </Field>
            <Field
              label="قیمت کل (تومان)"
              htmlFor="price"
              required={!priceNegotiable}
              error={errors.price?.message}
            >
              {moneyField("price", "price", priceNegotiable)}
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={priceNegotiable}
              onCheckedChange={(v) =>
                setValue("priceNegotiable", Boolean(v), {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            />
            <span>قیمت روز (بدون مبلغ مشخص)</span>
          </label>
        </>
      )}

      <SectionTitle title="روش پرداخت" />
      <div className="space-y-2">
        <p className="text-sm font-medium">
          روش پرداخت <span className="text-destructive">*</span>
        </p>
        <div className="flex flex-wrap gap-4">
          {(
            [
              ["paymentCash", "نقد"],
              ["paymentInstallment", "اقساط"],
              ["paymentBarter", "تهاتر / معاوضه"],
            ] as const
          ).map(([name, label]) => (
            <label key={name} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={watch(name)}
                onCheckedChange={(v) =>
                  setValue(name, Boolean(v), {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        {errors.paymentCash?.message ? (
          <p className="text-xs font-medium text-destructive">
            {errors.paymentCash.message}
          </p>
        ) : null}
      </div>

      <Field label="توضیح قیمت" htmlFor="priceNotes" required error={errors.priceNotes?.message}>
        <Textarea id="priceNotes" rows={3} {...register("priceNotes")} />
      </Field>
      {!isRent && priceNegotiable ? (
        <p className="text-xs text-muted-foreground">
          با فعال بودن «قیمت روز»، وارد کردن قیمت کل اجباری نیست.
        </p>
      ) : null}
      <Label className="sr-only">قیمت</Label>
    </div>
  );
}
