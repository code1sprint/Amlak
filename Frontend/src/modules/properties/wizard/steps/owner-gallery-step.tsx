"use client";

import * as React from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { BookUserIcon, SearchIcon, StarIcon, UserPlusIcon } from "lucide-react";

import {
  FILE_OWNERSHIP_LABELS,
  INTRODUCTION_METHOD_LABELS,
  PROPERTY_STATUS_LABELS,
  USER_ROLE_LABELS,
} from "@/constants";
import {
  FileOwnership,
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
import { sanitizePhoneInput, toLatinDigits } from "@/utils/phone";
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
  currentUserId,
  canFullManage = true,
}: {
  form: UseFormReturn<PropertyFormValues>;
  owners: Customer[];
  consultants: User[];
  onOwnersChange: (owners: Customer[]) => void;
  imageMeta: PropertyImage[];
  onImagesChange: (images: PropertyImage[]) => void;
  busy?: boolean;
  /** Auto-selected as agency team collaborator when fileOwnership is AGENCY. */
  currentUserId?: string;
  /** When false (limited agency team edit), hide private notes and ownership controls stay read-mostly. */
  canFullManage?: boolean;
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
  const [contactSearch, setContactSearch] = React.useState("");
  const fileOwnership = watch("fileOwnership");
  const isConfidential = watch("isConfidential");
  const followerIds = watch("followerIds") ?? [];
  const coverImageIndex = watch("coverImageIndex") ?? 0;
  const consultantId = watch("consultantId");
  const isAgency = fileOwnership === FileOwnership.AGENCY;
  const lockedTeamId = consultantId || currentUserId;

  // Keep primary consultant on the agency team list.
  React.useEffect(() => {
    if (!isAgency || !lockedTeamId) return;
    if (followerIds.includes(lockedTeamId)) return;
    setValue("followerIds", [...followerIds, lockedTeamId], { shouldDirty: false });
  }, [isAgency, lockedTeamId, followerIds, setValue]);

  const selectFileOwnership = (v: FileOwnership) => {
    setValue("fileOwnership", v, { shouldDirty: true });
    if (v === FileOwnership.AGENCY) {
      setValue("isConfidential", false, { shouldDirty: true });
      if (lockedTeamId) {
        const next = followerIds.includes(lockedTeamId)
          ? followerIds
          : [...followerIds, lockedTeamId];
        setValue("followerIds", next, { shouldDirty: true });
      }
    } else {
      setValue("followerIds", [], { shouldDirty: true });
    }
  };

  const setConfidential = (checked: boolean) => {
    if (!canFullManage) return;
    if (checked) {
      setValue("isConfidential", true, { shouldDirty: true });
      setValue("fileOwnership", FileOwnership.CONSULTANT, { shouldDirty: true });
      setValue("followerIds", [], { shouldDirty: true });
      return;
    }
    setValue("isConfidential", false, { shouldDirty: true });
  };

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
    setContactSearch("");
  };

  const filteredContacts = React.useMemo(() => {
    const q = toLatinDigits(contactSearch).trim().toLowerCase();
    if (!q) return owners;
    return owners.filter((c) => {
      const name = (c.name ?? "").toLowerCase();
      const mobile = toLatinDigits(c.mobile ?? "").toLowerCase();
      const phone = toLatinDigits(c.phone ?? "").toLowerCase();
      return name.includes(q) || mobile.includes(q) || phone.includes(q);
    });
  }, [owners, contactSearch]);

  const toggleFollower = (id: string) => {
    if (!canFullManage) return;
    // Primary consultant cannot be removed from agency team.
    if (lockedTeamId && id === lockedTeamId && followerIds.includes(id)) {
      return;
    }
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
                  disabled={!canFullManage}
                />
              )}
            />
          </Field>          <Field label="طریقه معرفی ملک" required error={errors.introductionMethod?.message}>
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

        <p className="rounded-lg border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          شماره مالک فقط برای مشاور این فایل، مدیر و مدیر ارشد قابل مشاهده است.
        </p>

        <SectionTitle title="نوع فایل و وضعیت" />

        <div className="space-y-2">
          <p className="text-sm font-medium">نوع فایل</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {Object.values(FileOwnership).map((v) => {
              const blocked =
                !canFullManage ||
                (v === FileOwnership.AGENCY && isConfidential);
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
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                      v === PropertyStatus.DRAFT,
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
              checked={isConfidential}
              disabled={!canFullManage || isAgency}
              onCheckedChange={(v) => setConfidential(Boolean(v))}
            />
            <span>این فایل محرمانه است</span>
          </label>
          {isAgency ? (
            <p className="text-xs text-muted-foreground">
              فایل‌های آژانس نمی‌توانند محرمانه باشند.
            </p>
          ) : null}
        </div>

        {isAgency ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">همکاران تیم (دسترسی محدود ویرایش)</p>
            <p className="text-xs text-muted-foreground">
              اعضای تیم می‌توانند عکس، قیمت، وضعیت و توضیحات عمومی را ویرایش کنند؛
              شماره مالک و یادداشت خصوصی فقط برای مشاور مسئول و مدیران است.
            </p>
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
        ) : null}

        <SectionTitle title="توضیحات تکمیلی" />

        <Field
          label="توضیحات عمومی"
          htmlFor="publicNotes"
          required
          error={errors.publicNotes?.message}
        >
          <Textarea id="publicNotes" rows={3} {...register("publicNotes")} />
        </Field>

        <SectionTitle
          title="گالری عکس‌های ملک"
          description="پس از آپلود، روی ستاره بزنید تا عکس شاخص مشخص شود."
        />
        <p className="text-sm font-medium">
          تصاویر ملک <span className="text-destructive">*</span>
        </p>
        <PropertyImageUpload
          images={imageMeta}
          onChange={onImagesChange}
          disabled={busy}
        />
        {errors.images?.message ? (
          <p className="text-xs font-medium text-destructive">
            {errors.images.message}
          </p>
        ) : null}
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

      <Dialog
        open={contactPickerOpen}
        onOpenChange={(open) => {
          setContactPickerOpen(open);
          if (!open) setContactSearch("");
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>دفترچه مخاطب</DialogTitle>
            <DialogDescription>
              یکی از مشتریان را به‌عنوان مالک انتخاب کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
              placeholder="جستجو با نام یا شماره…"
              className="ps-8"
              autoFocus
            />
          </div>
          <div className="max-h-[50vh] space-y-1 overflow-y-auto">
            {owners.length === 0 ? (
              <p className="text-sm text-muted-foreground">مخاطبی یافت نشد.</p>
            ) : filteredContacts.length === 0 ? (
              <p className="text-sm text-muted-foreground">نتیجه‌ای برای این جستجو نیست.</p>
            ) : (
              filteredContacts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => pickContact(c)}
                  className="flex w-full flex-col rounded-lg border border-transparent px-3 py-2 text-right hover:border-border hover:bg-muted/40"
                >
                  <span className="text-sm font-medium">{c.name}</span>
                  <span className="text-xs text-muted-foreground" dir="ltr">
                    {c.contactRestricted
                      ? "شماره محفوظ"
                      : c.mobile || c.phone || "بدون شماره"}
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
