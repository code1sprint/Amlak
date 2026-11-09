"use client";

import * as React from "react";
import { Controller, type Path, type UseFormReturn } from "react-hook-form";

import { commercialRentInvolvesGoodwill, isLand, isPreSaleListing, isShop, rentContractHasMonthlyRent } from "@/constants";
import { DealType, RentContractType } from "@/types";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { blockNonNumericKey } from "@/components/ui/number-input";
import { NumberInput } from "@/components/ui/number-input";
import type { PropertyFormValues } from "@/modules/properties/property-schema";
import { Field, SectionTitle } from "../wizard-fields";
import { toLatinDigits } from "@/utils/phone";

type MoneyFieldName = Extract<
  Path<PropertyFormValues>,
  | "price"
  | "pricePerMeter"
  | "mortgage"
  | "rent"
  | "conversionRate"
  | "monthlyCharge"
  | "downPayment"
  | "installmentAmount"
  | "deliveryPayment"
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
  const rentContractType = watch("rentContractType");
  const rentConvertible = watch("rentConvertible");
  const area = resolveArea(watch("area"));
  const isRent = dealType === DealType.RENT;
  const isSale = dealType === DealType.SALE;
  const propertyType = watch("propertyType");
  const land = isLand(propertyType);
  const shop = isShop(propertyType);
  const preSale = isPreSaleListing(propertyType, dealType);
  const isQuickEntry = isSale || isRent || preSale;

  const showMortgage =
    !isRent ||
    rentContractType === RentContractType.MORTGAGE_ONLY ||
    rentContractType === RentContractType.MORTGAGE_AND_RENT ||
    rentContractType === RentContractType.RENT_ONLY ||
    !rentContractType;
  const mortgageRequired =
    rentContractType === RentContractType.MORTGAGE_ONLY ||
    rentContractType === RentContractType.MORTGAGE_AND_RENT;
  const showMonthlyRent =
    !isRent ||
    rentContractType === RentContractType.MORTGAGE_AND_RENT ||
    rentContractType === RentContractType.RENT_ONLY ||
    !rentContractType;
  const rentRequired =
    rentContractType === RentContractType.MORTGAGE_AND_RENT ||
    rentContractType === RentContractType.RENT_ONLY;
  const showRentPaymentDue =
    isRent && rentContractHasMonthlyRent(rentContractType);
  const goodwillPricing =
    isRent && commercialRentInvolvesGoodwill(watch("commercialRentSubject"));
  const mortgageLabel = goodwillPricing
    ? "مبلغ رهن سرقفلی (تومان)"
    : "رهن / ودیعه (تومان)";
  const rentLabel = goodwillPricing
    ? "اجاره سرقفلی (تومان)"
    : "اجاره ماهانه (تومان)";

  React.useEffect(() => {
    if (!isRent) return;
    if (rentContractType === RentContractType.MORTGAGE_ONLY) {
      setValue("rent", 0, { shouldDirty: true, shouldValidate: true });
      setValue("rentPaymentDue", "", { shouldDirty: true, shouldValidate: true });
    }
  }, [isRent, rentContractType, setValue]);

  React.useEffect(() => {
    if (!isRent) return;
    if (!rentConvertible) {
      setValue("conversionRate", undefined, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }, [isRent, rentConvertible, setValue]);

  React.useEffect(() => {
    if (!isRent) return;
    if (!showRentPaymentDue) {
      setValue("rentPaymentDue", "", { shouldDirty: true, shouldValidate: true });
    }
  }, [isRent, showRentPaymentDue, setValue]);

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
          <SectionTitle
            title="رهن و اجاره"
            description="مبالغ بر اساس نوع قرارداد اجاره (مرحله اطلاعات پایه)."
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {showMortgage ? (
              <Field
                label={mortgageLabel}
                htmlFor="mortgage"
                required={mortgageRequired}
                error={errors.mortgage?.message}
              >
                {moneyField("mortgage", "mortgage")}
              </Field>
            ) : null}
            {showMonthlyRent && rentContractType !== RentContractType.MORTGAGE_ONLY ? (
              <Field
                label={rentLabel}
                htmlFor="rent"
                required={rentRequired}
                error={errors.rent?.message}
              >
                {moneyField("rent", "rent")}
              </Field>
            ) : null}
            <Field
              label="شارژ ماهانه ساختمان (تومان)"
              htmlFor="monthlyCharge"
              error={errors.monthlyCharge?.message}
            >
              {moneyField("monthlyCharge", "monthlyCharge")}
            </Field>
          </div>
          {rentContractType === RentContractType.MORTGAGE_ONLY ? (
            <p className="text-xs text-muted-foreground">
              برای رهن کامل، اجاره ماهانه صفر در نظر گرفته می‌شود.
            </p>
          ) : null}
          {rentContractType === RentContractType.RENT_ONLY ? (
            <p className="text-xs text-muted-foreground">
              برای اجاره خالی، رهن اختیاری است (می‌تواند صفر باشد).
            </p>
          ) : null}
          {goodwillPricing ? (
            <p className="text-xs text-muted-foreground">
              مبلغ رهن و اجاره مربوط به سرقفلی / حق کسب است.
            </p>
          ) : null}

          <div className="space-y-3 rounded-lg border border-border/60 p-4">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={Boolean(rentConvertible)}
                onCheckedChange={(v) =>
                  setValue("rentConvertible", Boolean(v), {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
              <span>قابلیت تبدیل رهن و اجاره</span>
            </label>
            {rentConvertible ? (
              <Field
                label="اجاره به‌ازای هر ۱۰۰ میلیون رهن (تومان)"
                htmlFor="conversionRate"
                required
                error={errors.conversionRate?.message}
              >
                {moneyField("conversionRate", "conversionRate")}
              </Field>
            ) : null}
            <p className="text-xs text-muted-foreground">
              نرخ تبدیل: مبلغ اجاره ماهانه معادل هر ۱۰۰ میلیون تومان رهن.
            </p>
          </div>

          {showRentPaymentDue ? (
            <Field
              label="موعد پرداخت اجاره"
              required
              error={errors.rentPaymentDue?.message}
            >
              <Controller
                control={control}
                name="rentPaymentDue"
                render={({ field }) => (
                  <div className="flex flex-wrap gap-3">
                    {(
                      [
                        ["MONTH_START", "اول ماه"],
                        ["MONTH_MID", "وسط ماه"],
                        ["MONTH_END", "آخر ماه"],
                      ] as const
                    ).map(([value, label]) => (
                      <label key={value} className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          className="size-4 accent-primary"
                          checked={field.value === value}
                          onChange={() =>
                            field.onChange(value)
                          }
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                )}
              />
            </Field>
          ) : null}
        </>
      ) : (
        <>
          <SectionTitle title="قیمت فروش" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label={
                land
                  ? "قیمت هر متر زمین (تومان)"
                  : shop
                    ? "قیمت هر متر مغازه (تومان)"
                    : "قیمت هر متر (تومان)"
              }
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

      {dealType !== DealType.RENT && dealType !== DealType.PRE_SALE && (
        <>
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
        </>
      )}

      <Field label="توضیح قیمت" htmlFor="priceNotes" required={!isQuickEntry} error={errors.priceNotes?.message}>
        <Textarea id="priceNotes" rows={3} {...register("priceNotes")} />
      </Field>
      {preSale ? (
        <div className="space-y-4 rounded-lg border border-border/60 p-4">
          <SectionTitle
            title="شرایط پرداخت پیش‌فروش"
            description="بیعانه، تعداد اقساط و مبلغ زمان تحویل."
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="بیعانه (تومان)"
              htmlFor="downPayment"
              required
              error={errors.downPayment?.message}
            >
              {moneyField("downPayment", "downPayment")}
            </Field>
            <Field
              label="تعداد اقساط"
              htmlFor="installmentCount"
              error={errors.installmentCount?.message}
            >
              <NumberInput id="installmentCount" placeholder="اختیاری" {...register("installmentCount")} />
            </Field>
            <Field
              label="مبلغ هر قسط تقریبی (تومان)"
              htmlFor="installmentAmount"
              error={errors.installmentAmount?.message}
            >
              {moneyField("installmentAmount", "installmentAmount")}
            </Field>
            <Field
              label="مبلغ زمان تحویل (تومان)"
              htmlFor="deliveryPayment"
              error={errors.deliveryPayment?.message}
            >
              {moneyField("deliveryPayment", "deliveryPayment")}
            </Field>
          </div>
        </div>
      ) : null}
      {!isRent && priceNegotiable ? (
        <p className="text-xs text-muted-foreground">
          با فعال بودن «قیمت روز»، وارد کردن قیمت کل اجباری نیست.
        </p>
      ) : null}
      <Label className="sr-only">قیمت</Label>
    </div>
  );
}
