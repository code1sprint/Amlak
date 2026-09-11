"use client";

import { type UseFormReturn } from "react-hook-form";

import { DealType } from "@/types";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PropertyFormValues } from "@/modules/properties/property-schema";
import { Field, SectionTitle } from "../wizard-fields";

export function PricingStep({
  form,
}: {
  form: UseFormReturn<PropertyFormValues>;
}) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;
  const dealType = watch("dealType");
  const priceNegotiable = watch("priceNegotiable");
  const isRent = dealType === DealType.RENT;

  return (
    <div className="space-y-6">
      {isRent ? (
        <>
          <SectionTitle title="رهن و اجاره" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="رهن (تومان)" htmlFor="mortgage" error={errors.mortgage?.message}>
              <Input
                id="mortgage"
                type="number"
                min={0}
                {...register("mortgage")}
              />
            </Field>
            <Field label="اجاره ماهانه (تومان)" htmlFor="rent" error={errors.rent?.message}>
              <Input id="rent" type="number" min={0} {...register("rent")} />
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
              error={errors.pricePerMeter?.message}
            >
              <Input
                id="pricePerMeter"
                type="number"
                min={0}
                disabled={priceNegotiable}
                {...register("pricePerMeter")}
              />
            </Field>
            <Field
              label="قیمت کل (تومان)"
              htmlFor="price"
              required={!priceNegotiable}
              error={errors.price?.message}
            >
              <Input
                id="price"
                type="number"
                min={0}
                disabled={priceNegotiable}
                {...register("price")}
              />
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
                setValue(name, Boolean(v), { shouldDirty: true })
              }
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      <Field label="توضیح قیمت" htmlFor="priceNotes" error={errors.priceNotes?.message}>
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
