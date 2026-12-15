"use client";

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import * as React from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { ChevronsUpDownIcon, UserPlusIcon } from "lucide-react";

import {
  INTRODUCTION_METHOD_LABELS,
  PROPERTY_STATUS_LABELS,
} from "@/constants";
import {
  DealType,
  IntroductionMethod,
  PropertyStatus,
  type Customer,
  type User,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PhoneInput } from "@/components/ui/phone-input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CustomerForm } from "@/modules/customers/customer-form";
import {
  PropertyImageUpload,
  type PropertyImage,
} from "@/modules/properties/property-image-upload";
import {
  PROPERTY_STATUS_VALUES,
  type PropertyFormValues,
} from "@/modules/properties/property-schema";
import { getCustomers } from "@/services/customer-service";
import { sanitizePhoneInput, toLatinDigits } from "@/utils/phone";
import { cn } from "@/lib/utils";
import { TeamCollaboratorsField } from "../team-collaborators-field";
import {
  Field,
  RHFSelect,
  SectionTitle,
  SENTINEL,
} from "../wizard-fields";

function mergeCustomers(...lists: Customer[][]): Customer[] {
  const map = new Map<string, Customer>();
  for (const list of lists) {
    for (const customer of list) {
      if (customer?.id) map.set(customer.id, customer);
    }
  }
  return [...map.values()].sort((a, b) =>
    (a.name || "").localeCompare(b.name || "", "fa"),
  );
}

function customerSearchHaystack(customer: Customer): string {
  return toLatinDigits(
    [customer.name, customer.mobile, customer.phone].filter(Boolean).join(" "),
  ).toLowerCase();
}

function OwnerNameCombobox({
  id,
  owners,
  selectedId,
  selectedName,
  invalid,
  disabled,
  onSelect,
  onSelectName,
}: {
  id?: string;
  owners: Customer[];
  selectedId: string;
  selectedName: string;
  invalid?: boolean;
  disabled?: boolean;
  onSelect: (customer: Customer) => void;
  onSelectName?: (name: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [remote, setRemote] = React.useState<Customer[]>([]);
  const [searching, setSearching] = React.useState(false);

  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setRemote([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(() => {
      void getCustomers({
        page: 1,
        limit: 50,
        search: q,
        sortBy: "name",
        sortOrder: "asc",
      })
        .then((res) => {
          if (!cancelled) setRemote(res.data);
        })
        .catch(() => {
          if (!cancelled) setRemote([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const options = React.useMemo(() => {
    const q = toLatinDigits(query).trim().toLowerCase();
    const merged = mergeCustomers(owners, remote);
    if (!q) return merged;
    return merged.filter((customer) => customerSearchHaystack(customer).includes(q));
  }, [owners, remote, query]);

  const label = selectedName.trim();
  const trimmedQuery = query.trim();

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={invalid || undefined}
            disabled={disabled}
            className={cn(
              "md:h-8 w-full justify-between font-normal",
              !label && "text-muted-foreground",
              invalid && "border-destructive aria-invalid:border-destructive",
            )}
          />
        }
      >
        <span className="truncate">{label || "انتخاب یا ثبت مالک"}</span>
        <ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--anchor-width) p-0">
        <Command shouldFilter={false}>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="جستجو با نام یا شماره، یا تایپ نام جدید…"
          />
          <CommandList>
            <CommandEmpty>
              <div className="p-3 text-center space-y-2">
                <p className="text-xs text-muted-foreground">
                  {searching ? "در حال جستجو…" : "مخاطبی با این مشخصات یافت نشد."}
                </p>
                {trimmedQuery && onSelectName && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="w-full text-xs gap-1.5"
                    onClick={() => {
                      onSelectName(trimmedQuery);
                      setOpen(false);
                      setQuery("");
                    }}
                  >
                    <UserPlusIcon className="size-3.5" />
                    استفاده از «{trimmedQuery}» به عنوان نام مالک
                  </Button>
                )}
              </div>
            </CommandEmpty>
            {trimmedQuery && onSelectName && !options.some((c) => c.name.trim() === trimmedQuery) && (
              <CommandGroup heading="نام جدید">
                <CommandItem
                  value={`custom-name-${trimmedQuery}`}
                  onSelect={() => {
                    onSelectName(trimmedQuery);
                    setOpen(false);
                    setQuery("");
                  }}
                  className="items-center gap-2 text-primary font-medium cursor-pointer"
                >
                  <UserPlusIcon className="size-4 shrink-0" />
                  <span>ثبت «{trimmedQuery}» به عنوان نام مالک</span>
                </CommandItem>
              </CommandGroup>
            )}
            {options.length > 0 ? (
              <CommandGroup heading="مخاطبین موجود">
                {options.map((customer) => (
                  <CommandItem
                    key={customer.id}
                    value={customer.id}
                    data-checked={customer.id === selectedId}
                    onSelect={() => {
                      onSelect(customer);
                      setOpen(false);
                      setQuery("");
                    }}
                    className="items-start"
                  >
                    <span className="flex min-w-0 flex-1 flex-col text-right">
                      <span className="truncate font-medium">{customer.name}</span>
                      <span className="text-xs text-muted-foreground" dir="ltr">
                        {customer.contactRestricted
                          ? "شماره محفوظ"
                          : customer.mobile || customer.phone || "بدون شماره"}
                      </span>
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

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
  const [directory, setDirectory] = React.useState(owners);
  const coverImageIndex = Number(watch("coverImageIndex") ?? 0);
  const ownerId = watch("ownerId");
  const ownerName = watch("ownerName");
  const ownerContactRestricted = watch("ownerContactRestricted");
  const dealType = watch("dealType");
  const isQuickEntry =
    dealType === DealType.SALE ||
    dealType === DealType.RENT ||
    dealType === DealType.PRE_SALE;

  React.useEffect(() => {
    setDirectory((prev) => mergeCustomers(prev, owners));
  }, [owners]);

  React.useEffect(() => {
    let cancelled = false;
    void getCustomers({
      page: 1,
      limit: 500,
      sortBy: "name",
      sortOrder: "asc",
    })
      .then((res) => {
        if (!cancelled) setDirectory((prev) => mergeCustomers(prev, res.data));
      })
      .catch(() => {
        /* keep owners already passed from the wizard */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const applyOwner = (customer: Customer) => {
    const next = mergeCustomers(directory, owners, [customer]);
    setDirectory(next);
    onOwnersChange(next);
    const restricted = Boolean(customer.contactRestricted);
    setValue("ownerId", customer.id, { shouldDirty: true });
    setValue("ownerName", customer.name, { shouldDirty: true, shouldValidate: true });
    setValue("ownerContactRestricted", restricted, {
      shouldDirty: true,
      shouldValidate: true,
    });
    // Restricted: clear phone — user must type it (proof of knowledge). Never leave a
    // confusing empty autofill with no explanation.
    setValue(
      "ownerMobile",
      restricted
        ? ""
        : sanitizePhoneInput(customer.mobile || customer.phone || ""),
      {
        shouldDirty: true,
        shouldValidate: true,
      },
    );
  };

  const applyCustomOwnerName = (name: string) => {
    setValue("ownerId", "", { shouldDirty: true });
    setValue("ownerName", name, { shouldDirty: true, shouldValidate: true });
    setValue("ownerContactRestricted", false, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleOwnerCreated = (customer: Customer) => {
    applyOwner(customer);
    setOwnerDialogOpen(false);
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
            <OwnerNameCombobox
              id="ownerName"
              owners={directory}
              selectedId={ownerId}
              selectedName={ownerName}
              invalid={Boolean(errors.ownerName)}
              disabled={!canFullManage}
              onSelect={applyOwner}
              onSelectName={applyCustomOwnerName}
            />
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
          </Field>
          <Field label="طریقه معرفی ملک" required={!isQuickEntry} error={errors.introductionMethod?.message}>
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

        {ownerContactRestricted ? (
          <p className="rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-xs text-amber-950 dark:text-amber-100">
            شماره این مالک محفوظ است؛ برای لینک کردن باید همان شماره را خودتان وارد
            کنید. در صورت عدم تطابق ثبت انجام نمی‌شود.
          </p>
        ) : (
          <p className="rounded-lg border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            شماره مالک فقط برای مشاور این فایل، مدیر و مدیر ارشد قابل مشاهده است.
          </p>
        )}

        <SectionTitle title="نوع فایل و وضعیت" />

        <TeamCollaboratorsField
          form={form}
          consultants={consultants}
          currentUserId={currentUserId}
          canFullManage={canFullManage}
        />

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

          <div className="flex flex-col justify-end">
            <Controller
              control={control}
              name="publishToSite"
              render={({ field }) => (
                <div className="flex items-center justify-between rounded-lg border p-3 shadow-xs">
                  <div className="space-y-0.5">
                    <Label htmlFor="publishToSite" className="text-sm font-medium cursor-pointer">
                      انتشار در وب‌سایت عمومی
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      نمایش خودکار این فایل در وب‌سایت و بخش املاک
                    </p>
                  </div>
                  <Switch
                    id="publishToSite"
                    checked={field.value ?? true}
                    onCheckedChange={field.onChange}
                  />
                </div>
              )}
            />
          </div>
        </div>

        <SectionTitle title="توضیحات تکمیلی" />

        <Field
          label="توضیحات عمومی"
          htmlFor="publicNotes"
          required={!isQuickEntry}
          error={errors.publicNotes?.message}
        >
          <Textarea id="publicNotes" rows={3} {...register("publicNotes")} />
        </Field>

        <SectionTitle
          title="گالری عکس‌های ملک"
          description="پس از آپلود، از روی همین تصاویر مشخص کنید کدام پیش‌نمایش باشد."
        />
        <p className="text-sm font-medium">
          تصاویر ملک{" "}
          {isQuickEntry ? (
            <span className="text-xs font-normal text-muted-foreground">
              (اختیاری)
            </span>
          ) : (
            <span className="text-destructive">*</span>
          )}
        </p>
        <PropertyImageUpload
          images={imageMeta}
          onChange={onImagesChange}
          disabled={busy}
          coverIndex={coverImageIndex}
          onCoverIndexChange={(index) =>
            setValue("coverImageIndex", index, {
              shouldDirty: true,
              shouldTouch: true,
              shouldValidate: true,
            })
          }
        />
        {errors.images?.message ? (
          <p className="text-xs font-medium text-destructive">
            {errors.images.message}
          </p>
        ) : null}
      </div>

      <ResponsiveDialog open={ownerDialogOpen} onOpenChange={setOwnerDialogOpen}>
        <ResponsiveDialogContent className="flex h-[90dvh] max-h-[90dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:h-[min(90vh,calc(100dvh-2.5rem))] sm:max-h-[min(90vh,calc(100dvh-2.5rem))] sm:max-w-2xl">
          <ResponsiveDialogHeader className="m-0 mb-0 shrink-0 border-b border-border/60 px-4 py-3 sm:px-6 sm:py-4">
            <ResponsiveDialogTitle>افزودن مالک جدید</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              پس از ذخیره، مالک به‌صورت خودکار در فرم انتخاب می‌شود.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <CustomerForm
            isDialogLayout
            consultants={consultants}
            onCancel={() => setOwnerDialogOpen(false)}
            onSuccess={handleOwnerCreated}
          />
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </>
  );
}
