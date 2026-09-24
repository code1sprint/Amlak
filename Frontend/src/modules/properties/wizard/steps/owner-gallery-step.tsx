"use client";

import * as React from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { ChevronsUpDownIcon, UserPlusIcon } from "lucide-react";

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
import { getCustomers } from "@/services/customer-service";
import { sanitizePhoneInput, toLatinDigits } from "@/utils/phone";
import { cn } from "@/lib/utils";
import {
  ChoiceButton,
  Field,
  RHFSelect,
  SectionTitle,
  SENTINEL,
  TagToggle,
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
}: {
  id?: string;
  owners: Customer[];
  selectedId: string;
  selectedName: string;
  invalid?: boolean;
  disabled?: boolean;
  onSelect: (customer: Customer) => void;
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
              "h-8 w-full justify-between font-normal",
              !label && "text-muted-foreground",
              invalid && "border-destructive aria-invalid:border-destructive",
            )}
          />
        }
      >
        <span className="truncate">{label || "انتخاب مالک"}</span>
        <ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--anchor-width) p-0">
        <Command shouldFilter={false}>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="جستجو با نام یا شماره…"
          />
          <CommandList>
            <CommandEmpty>
              {searching ? "در حال جستجو…" : "مخاطبی یافت نشد."}
            </CommandEmpty>
            {options.length > 0 ? (
              <CommandGroup>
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
  const fileOwnership = watch("fileOwnership");
  const isConfidential = watch("isConfidential");
  const followerIds = watch("followerIds") ?? [];
  const coverImageIndex = Number(watch("coverImageIndex") ?? 0);
  const consultantId = watch("consultantId");
  const ownerId = watch("ownerId");
  const ownerName = watch("ownerName");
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
    setValue("ownerId", customer.id, { shouldDirty: true });
    setValue("ownerName", customer.name, { shouldDirty: true, shouldValidate: true });
    setValue("ownerMobile", sanitizePhoneInput(customer.mobile || customer.phone || ""), {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleOwnerCreated = (customer: Customer) => {
    applyOwner(customer);
    setOwnerDialogOpen(false);
  };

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
          <Field label="طریقه معرفی ملک" required error={errors.introductionMethod?.message}>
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
          description="پس از آپلود، از روی همین تصاویر مشخص کنید کدام پیش‌نمایش باشد."
        />
        <p className="text-sm font-medium">
          تصاویر ملک <span className="text-destructive">*</span>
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
