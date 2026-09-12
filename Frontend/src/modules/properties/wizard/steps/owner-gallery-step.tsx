"use client";

import * as React from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { BookUserIcon, StarIcon, UserPlusIcon } from "lucide-react";

import {
  FILE_OWNERSHIP_LABELS,
  FILE_SCOPE_LABELS,
  INTRODUCTION_METHOD_LABELS,
  PROPERTY_STATUS_LABELS,
  USER_ROLE_LABELS,
} from "@/constants";
import {
  FileOwnership,
  FileScope,
  IntroductionMethod,
  PropertyStatus,
  type Customer,
  type User,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PhoneInput } from "@/components/ui/phone-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CustomerForm } from "@/modules/customers/customer-form";
import {
  PropertyImageUpload,
  urlsToPropertyImages,
  type PropertyImage,
} from "@/modules/properties/property-image-upload";
import {
  PROPERTY_STATUS_VALUES,
  type PropertyFormValues,
} from "@/modules/properties/property-schema";
import { sanitizePhoneInput } from "@/utils/phone";
import { resolveMediaUrl } from "@/utils/media";
import {
  ChoiceButton,
  Field,
  RHFSelect,
  SectionTitle,
  SENTINEL,
  TagToggle,
} from "../wizard-fields";

export function OwnerGalleryStep({
  form,
  owners,
  consultants,
  onOwnersChange,
  imageMeta,
  onImagesChange,
  busy,
}: {
  form: UseFormReturn<PropertyFormValues>;
  owners: Customer[];
  consultants: User[];
  onOwnersChange: (owners: Customer[]) => void;
  imageMeta: PropertyImage[];
  onImagesChange: (images: PropertyImage[]) => void;
  busy?: boolean;
}) {
  const {
    register,
    control,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const [ownerDialogOpen, setOwnerDialogOpen] = React.useState(false);
  const [contactPickerOpen, setContactPickerOpen] = React.useState(false);
  const fileOwnership = watch("fileOwnership");
  const followerIds = watch("followerIds") ?? [];
  const coverImageIndex = watch("coverImageIndex") ?? 0;

  const handleOwnerCreated = (customer: Customer) => {
    onOwnersChange(
      owners.some((c) => c.id === customer.id) ? owners : [...owners, customer],
    );
    setValue("ownerId", customer.id, { shouldDirty: true });
    setValue("ownerName", customer.name, { shouldDirty: true, shouldValidate: true });
    setValue("ownerMobile", sanitizePhoneInput(customer.mobile || customer.phone || ""), {
      shouldDirty: true,
      shouldValidate: true,
    });
    setOwnerDialogOpen(false);
  };

  const pickContact = (customer: Customer) => {
    setValue("ownerId", customer.id, { shouldDirty: true });
    setValue("ownerName", customer.name, { shouldDirty: true, shouldValidate: true });
    setValue("ownerMobile", sanitizePhoneInput(customer.mobile || customer.phone || ""), {
      shouldDirty: true,
      shouldValidate: true,
    });
    setContactPickerOpen(false);
  };

  const toggleFollower = (id: string) => {
    const next = followerIds.includes(id)
      ? followerIds.filter((x) => x !== id)
      : [...followerIds, id];
    setValue("followerIds", next, { shouldDirty: true });
  };

  return (
    <>
      <div className="space-y-6">
        <SectionTitle title="اطلاعات مالک" />

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setContactPickerOpen(true)}
          >
            <BookUserIcon />
            پر کردن مالک از دفترچه مخاطب
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOwnerDialogOpen(true)}
          >
            <UserPlusIcon />
            افزودن مالک جدید
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="نام مالک"
            htmlFor="ownerName"
            required
            error={errors.ownerName?.message}
          >
            <Input id="ownerName" {...register("ownerName")} />
          </Field>
          <Field
            label="شماره موبایل مالک"
            htmlFor="ownerMobile"
            required
            error={errors.ownerMobile?.message}
          >
            <Controller
              control={control}
              name="ownerMobile"
              render={({ field }) => (
                <PhoneInput
                  id="ownerMobile"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  name={field.name}
                />
              )}
            />
          </Field>          <Field label="طریقه معرفی ملک" error={errors.introductionMethod?.message}>
            <Controller
              control={control}
              name="introductionMethod"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(IntroductionMethod).map((v) => ({
                      value: v,
                      label: INTRODUCTION_METHOD_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
        </div>

        <label className="flex items-start gap-2 text-sm">
          <Checkbox
            checked={watch("hideOwnerPhone")}
            onCheckedChange={(v) =>
              setValue("hideOwnerPhone", Boolean(v), { shouldDirty: true })
            }
            className="mt-0.5"
          />
          <span>
            لطفا شماره مالک فقط برای من و مدیرعامل مجموعه نمایش داده شود
          </span>
        </label>

        <SectionTitle title="نوع فایل و وضعیت" />

        <div className="space-y-2">
          <p className="text-sm font-medium">نوع فایل</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {Object.values(FileOwnership).map((v) => (
              <ChoiceButton
                key={v}
                selected={fileOwnership === v}
                onClick={() =>
                  setValue("fileOwnership", v, { shouldDirty: true })
                }
                className="text-right"
              >
                {FILE_OWNERSHIP_LABELS[v]}
              </ChoiceButton>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="محدوده فایل" error={errors.fileScope?.message}>
            <Controller
              control={control}
              name="fileScope"
              render={({ field }) => (
                <RHFSelect
                  value={field.value || (SENTINEL as never)}
                  onChange={(v) => field.onChange(v === SENTINEL ? "" : v)}
                  placeholder="انتخاب"
                  options={[
                    { value: SENTINEL, label: "—" },
                    ...Object.values(FileScope).map((v) => ({
                      value: v,
                      label: FILE_SCOPE_LABELS[v],
                    })),
                  ]}
                />
              )}
            />
          </Field>
          <Field label="وضعیت فایل" error={errors.status?.message}>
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
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={watch("isConfidential")}
              onCheckedChange={(v) =>
                setValue("isConfidential", Boolean(v), { shouldDirty: true })
              }
            />
            <span>این فایل محرمانه است</span>
          </label>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">منشی / مسئول پیگیری</p>
          <div className="flex flex-wrap gap-2">
            {consultants.map((u) => (
              <TagToggle
                key={u.id}
                label={`${u.name} (${USER_ROLE_LABELS[u.role]})`}
                selected={followerIds.includes(u.id)}
                onToggle={() => toggleFollower(u.id)}
              />
            ))}
          </div>
        </div>

        <SectionTitle title="توضیحات تکمیلی" />

        <Field
          label="توضیحات خصوصی (فقط برای شما و مدیر)"
          htmlFor="privateNotes"
          error={errors.privateNotes?.message}
        >
          <Textarea id="privateNotes" rows={3} {...register("privateNotes")} />
        </Field>
        <Field
          label="توضیحات عمومی"
          htmlFor="publicNotes"
          error={errors.publicNotes?.message}
        >
          <Textarea id="publicNotes" rows={3} {...register("publicNotes")} />
        </Field>

        <SectionTitle
          title="گالری عکس‌های ملک"
          description="پس از آپلود، روی ستاره بزنید تا عکس شاخص مشخص شود."
        />
        <PropertyImageUpload
          images={imageMeta}
          onChange={onImagesChange}
          disabled={busy}
        />
        {imageMeta.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {imageMeta.map((img, index) => (
              <button
                key={`${img.url}-${index}`}
                type="button"
                onClick={() =>
                  setValue("coverImageIndex", index, { shouldDirty: true })
                }
                className="relative overflow-hidden rounded-lg border border-border/60"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveMediaUrl(img.url) ?? img.url}
                  alt={img.name}
                  className="aspect-[4/3] w-full object-cover"
                />
                <span
                  className={`absolute left-2 top-2 rounded-full p-1 ${
                    coverImageIndex === index
                      ? "bg-warning text-warning-foreground"
                      : "bg-black/50 text-white"
                  }`}
                >
                  <StarIcon className="size-3.5" />
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <Dialog open={contactPickerOpen} onOpenChange={setContactPickerOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>دفترچه مخاطب</DialogTitle>
            <DialogDescription>
              یکی از مشتریان را به‌عنوان مالک انتخاب کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[50vh] space-y-1 overflow-y-auto">
            {owners.length === 0 ? (
              <p className="text-sm text-muted-foreground">مخاطبی یافت نشد.</p>
            ) : (
              owners.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => pickContact(c)}
                  className="flex w-full flex-col rounded-lg border border-transparent px-3 py-2 text-right hover:border-border hover:bg-muted/40"
                >
                  <span className="text-sm font-medium">{c.name}</span>
                  <span className="text-xs text-muted-foreground" dir="ltr">
                    {c.mobile || c.phone}
                  </span>
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={ownerDialogOpen} onOpenChange={setOwnerDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>افزودن مالک جدید</DialogTitle>
            <DialogDescription>
              پس از ذخیره، مالک به‌صورت خودکار در فرم انتخاب می‌شود.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto pr-1">
            <CustomerForm
              consultants={consultants}
              onSuccess={handleOwnerCreated}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export { urlsToPropertyImages };
