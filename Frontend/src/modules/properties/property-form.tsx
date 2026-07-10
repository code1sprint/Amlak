"use client";

/**
 * AMLAK CRM — Property Form
 * --------------------------
 * Single reusable form for creating and editing properties. Uses React Hook
 * Form with a Zod resolver for validation. Designed to be embedded inside a
 * Dialog (list page) and standalone (detail page edit panel).
 *
 * Works in CREATE mode by default; pass an existing `property` to switch to
 * EDIT mode.
 */

import * as React from "react";
import {
  Controller,
  type Resolver,
  useForm,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, MapPinIcon, UserPlusIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { toast } from "sonner";

import {
  IRANIAN_CITIES,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  TEHRAN_DISTRICTS,
  USER_ROLE_LABELS,
} from "@/constants";
import {
  ArchiveCategory,
  PropertyStatus,
  PropertyType,
  type CreatePropertyInput,
  type Customer,
  type Property,
  type User,
} from "@/types";
import { usePropertyStore } from "@/store/property-store";
import { useArchiveStore } from "@/store/archive-store";
import { useUserStore } from "@/store/user-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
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
} from "./property-image-upload";
import {
  PROPERTY_STATUS_VALUES,
  PROPERTY_TYPE_VALUES,
  formValuesToCreateInput,
  propertyDefaultValues,
  propertySchema,
  propertyToFormValues,
  type PropertyFormValues,
} from "./property-schema";

/**
 * MapLibre touches `window`, so the location picker is loaded client-side only.
 * This keeps the property form SSR-safe and defers the (heavy) map bundle until
 * the user actually opens the map.
 */
const LocationPicker = dynamic(
  () =>
    import("@/components/map/LocationPicker").then((m) => m.LocationPicker),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
      </div>
    ),
  },
);

export interface PropertyFormProps {
  /** Existing property for EDIT mode. Omit for CREATE mode. */
  property?: Pick<Property, "id"> & Partial<CreatePropertyInput>;
  /** Selectable owners (customers) for the owner dropdown. */
  owners?: Customer[];
  /** Selectable consultants (users) for the consultant dropdown. */
  consultants?: User[];
  /** Fired with the created/updated property on a successful submit. */
  onSuccess?: (property: Property) => void;
  /** Optional label override for the submit button. */
  submitLabel?: string;
  /** Disable the submit button while the parent is performing work. */
  loading?: boolean;
  className?: string;
}

const OWNER_SENTINEL = "__none__";
const CONSULTANT_SENTINEL = "__none__";
const CITY_SENTINEL = "__none__";
const DISTRICT_SENTINEL = "__none__";

/** Small helper rendering a label + field + inline error. */
function Field({
  label,
  htmlFor,
  error,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-destructive">{error}</p>
      ) : null}
    </div>
  );
}

/** Controlled base-ui Select bound to a value/onChange pair. */
function RHFSelect<T extends string>({
  value,
  onChange,
  placeholder,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
  options: { value: T; label: string }[];
  ariaLabel?: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)} items={options}>
      <SelectTrigger className="w-full" aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function PropertyForm({
  property,
  owners = [],
  consultants = [],
  onSuccess,
  submitLabel,
  loading = false,
  className,
}: PropertyFormProps) {
  const isEdit = Boolean(property?.id);
  const createProperty = usePropertyStore((s) => s.createProperty);
  const updateProperty = usePropertyStore((s) => s.updateProperty);
  const uploadArchiveItem = useArchiveStore((s) => s.uploadItem);
  const currentUser = useUserStore((s) => s.currentUser);

  const resolver = zodResolver(propertySchema) as unknown as Resolver<PropertyFormValues>;

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PropertyFormValues>({
    resolver,
    defaultValues: property ? propertyToFormValues(property) : propertyDefaultValues,
    mode: "onTouched",
  });

  // --- Image upload state ------------------------------------------------
  // Rich metadata (url/name/size/fileType) for every image currently attached
  // to the form. Items flagged `isNew` were added this session and must be
  // persisted into the document archive on submit; pre-existing URLs (edit
  // mode) are skipped to avoid duplicating archive entries.
  const [imageMeta, setImageMeta] = React.useState<PropertyImage[]>(() =>
    property?.images?.length ? urlsToPropertyImages(property.images) : [],
  );
  const [archiving, setArchiving] = React.useState(false);

  // Reset form + image list when the target property changes (e.g. switching
  // edit targets or reopening the dialog).
  React.useEffect(() => {
    reset(property ? propertyToFormValues(property) : propertyDefaultValues);
    setImageMeta(property?.images?.length ? urlsToPropertyImages(property.images) : []);
  }, [property, reset]);

  /** Sync uploader state into the form's `images` field for validation. */
  const handleImagesChange = (next: PropertyImage[]) => {
    setImageMeta(next);
    setValue("images", next.map((i) => i.url), {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  /** Persist newly added images into the archive so they show up there. */
  const persistImagesToArchive = async (
    images: PropertyImage[],
    saved: Property,
  ): Promise<void> => {
    const uploaderId = currentUser?.id ?? "u-002";
    for (const img of images) {
      await uploadArchiveItem({
        name: img.name || `تصویر ملک ${saved.code}`,
        category: ArchiveCategory.IMAGE,
        tags: ["ملک", saved.code].filter(Boolean),
        size: img.size,
        fileType: img.fileType,
        url: img.url,
        uploadedBy: uploaderId,
      });
    }
  };

  // --- Submit ------------------------------------------------------------
  const onSubmit = async (values: PropertyFormValues) => {
    const payload = formValuesToCreateInput(values);
    try {
      const saved = isEdit && property?.id
        ? await updateProperty(property.id, payload)
        : await createProperty(payload);

      toast.success(isEdit ? "ملک با موفقیت به‌روزرسانی شد" : "ملک با موفقیت ایجاد شد");

      // Archive newly added images — done before onSuccess so the dialog only
      // closes once both the property and its images are persisted.
      const newImages = imageMeta.filter((i) => i.isNew);
      if (newImages.length > 0) {
        setArchiving(true);
        try {
          await persistImagesToArchive(newImages, saved);
          toast.success(`${newImages.length} تصویر در آرشیو ذخیره شد`);
        } catch {
          toast.error("ذخیره تصاویر در آرشیو ناموفق بود");
        } finally {
          setArchiving(false);
        }
      }

      onSuccess?.(saved);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "ذخیره ملک ناموفق بود",
      );
    }
  };

  const busy = loading || isSubmitting || archiving;

  // Inline "add new owner" flow — a nested dialog reuses CustomerForm so the
  // user can register an owner without ever leaving the property form. The
  // freshly created owner is merged into the dropdown and auto-selected,
  // preserving all the property data already entered.
  const [extraOwners, setExtraOwners] = React.useState<Customer[]>([]);
  const [ownerDialogOpen, setOwnerDialogOpen] = React.useState(false);

  const handleOwnerCreated = (customer: Customer) => {
    setExtraOwners((prev) =>
      prev.some((c) => c.id === customer.id) ? prev : [...prev, customer],
    );
    setValue("ownerId", customer.id, { shouldDirty: true, shouldValidate: true });
    setOwnerDialogOpen(false);
  };

  const ownerOptions = [...owners, ...extraOwners].map((c) => ({
    value: c.id,
    label: `${c.name}${c.phone ? ` — ${c.phone}` : ""}`,
  }));
  const consultantOptions = consultants.map((u) => ({
    value: u.id,
    label: `${u.name} (${USER_ROLE_LABELS[u.role]})`,
  }));

  const parking = watch("parking");
  const elevator = watch("elevator");
  const warehouse = watch("warehouse");
  const city = watch("city");
  const coordinates = watch("coordinates");

  // Inline map location picker — toggled within the coordinates section so the
  // user can pick lat/lng from the map instead of typing them by hand.
  const [pickerOpen, setPickerOpen] = React.useState(false);

  return (
    <>
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn("space-y-4", className)}
      noValidate
    >
      {/* Identity */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="کد ملک" htmlFor="code" required error={errors.code?.message}>
          <Input
            id="code"
            placeholder="P-001"
            aria-invalid={Boolean(errors.code)}
            {...register("code")}
          />
        </Field>
        <Field label="عنوان" htmlFor="title" required error={errors.title?.message}>
          <Input
            id="title"
            placeholder="e.g. آپارتمان لوکس سعادت‌آباد"
            aria-invalid={Boolean(errors.title)}
            {...register("title")}
          />
        </Field>
      </div>

      <Field label="آدرس" htmlFor="address" required error={errors.address?.message}>
        <Input
          id="address"
          placeholder="خیابان، پلاک، …"
          aria-invalid={Boolean(errors.address)}
          {...register("address")}
        />
      </Field>

      {/* Location */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="شهر" required error={errors.city?.message}>
          <Controller
            control={control}
            name="city"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (CITY_SENTINEL as never)}
                onChange={(v) => field.onChange(v === CITY_SENTINEL ? "" : v)}
                placeholder="انتخاب شهر"
                options={[
                  { value: CITY_SENTINEL, label: "—" },
                  ...IRANIAN_CITIES.map((c) => ({ value: c, label: c })),
                ]}
              />
            )}
          />
        </Field>
        <Field label="منطقه" error={errors.district?.message}>
          <Controller
            control={control}
            name="district"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (DISTRICT_SENTINEL as never)}
                onChange={(v) => field.onChange(v === DISTRICT_SENTINEL ? "" : v)}
                placeholder="انتخاب منطقه"
                options={[
                  { value: DISTRICT_SENTINEL, label: "—" },
                  ...TEHRAN_DISTRICTS.map((d) => ({ value: d, label: d })),
                ]}
              />
            )}
          />
          {city && city !== "تهران" ? (
            <p className="text-[11px] text-muted-foreground">
              مناطق نمایش‌داده‌شده مربوط به تهران هستند — در صورت انتخاب شهر دیگر، دستی وارد کنید.
            </p>
          ) : null}
        </Field>
      </div>

      {/* Specs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Field label="متراژ (م²)" htmlFor="area" required error={errors.area?.message}>
          <Input
            id="area"
            type="number"
            min={0}
            step="any"
            placeholder="0"
            aria-invalid={Boolean(errors.area)}
            {...register("area")}
          />
        </Field>
        <Field label="تعداد اتاق" htmlFor="rooms" error={errors.rooms?.message}>
          <Input
            id="rooms"
            type="number"
            min={0}
            step="1"
            placeholder="0"
            aria-invalid={Boolean(errors.rooms)}
            {...register("rooms")}
          />
        </Field>
        <Field label="طبقه" htmlFor="floor" error={errors.floor?.message}>
          <Input
            id="floor"
            type="number"
            step="1"
            placeholder="0"
            aria-invalid={Boolean(errors.floor)}
            {...register("floor")}
          />
        </Field>
        <Field
          label="نوع ملک"
          required
          error={errors.propertyType?.message}
        >
          <Controller
            control={control}
            name="propertyType"
            render={({ field }) => (
              <RHFSelect
                value={field.value}
                onChange={field.onChange}
                options={PROPERTY_TYPE_VALUES.map((v) => ({
                  value: v as PropertyType,
                  label: PROPERTY_TYPE_LABELS[v as PropertyType],
                }))}
              />
            )}
          />
        </Field>
      </div>

      {/* Pricing */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="قیمت کل" htmlFor="price" required error={errors.price?.message}>
          <Input
            id="price"
            type="number"
            min={0}
            step="any"
            placeholder="0"
            aria-invalid={Boolean(errors.price)}
            {...register("price")}
          />
        </Field>
        <Field label="رهن" htmlFor="mortgage" error={errors.mortgage?.message}>
          <Input
            id="mortgage"
            type="number"
            min={0}
            step="any"
            placeholder="0"
            aria-invalid={Boolean(errors.mortgage)}
            {...register("mortgage")}
          />
        </Field>
        <Field label="اجاره" htmlFor="rent" error={errors.rent?.message}>
          <Input
            id="rent"
            type="number"
            min={0}
            step="any"
            placeholder="0"
            aria-invalid={Boolean(errors.rent)}
            {...register("rent")}
          />
        </Field>
      </div>

      {/* Amenities */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Controller
          control={control}
          name="parking"
          render={({ field }) => (
            <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2">
              <Label htmlFor="parking" className="cursor-pointer">پارکینگ</Label>
              <Switch
                id="parking"
                checked={parking}
                onCheckedChange={field.onChange}
              />
            </div>
          )}
        />
        <Controller
          control={control}
          name="elevator"
          render={({ field }) => (
            <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2">
              <Label htmlFor="elevator" className="cursor-pointer">آسانسور</Label>
              <Switch
                id="elevator"
                checked={elevator}
                onCheckedChange={field.onChange}
              />
            </div>
          )}
        />
        <Controller
          control={control}
          name="warehouse"
          render={({ field }) => (
            <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2">
              <Label htmlFor="warehouse" className="cursor-pointer">انباری</Label>
              <Switch
                id="warehouse"
                checked={warehouse}
                onCheckedChange={field.onChange}
              />
            </div>
          )}
        />
      </div>

      {/* Status + assignments */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="وضعیت" required error={errors.status?.message}>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <RHFSelect
                value={field.value}
                onChange={field.onChange}
                options={PROPERTY_STATUS_VALUES.map((v) => ({
                  value: v as PropertyStatus,
                  label: PROPERTY_STATUS_LABELS[v as PropertyStatus],
                }))}
              />
            )}
          />
        </Field>
        <Field label="مالک" error={errors.ownerId?.message}>
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <Controller
                control={control}
                name="ownerId"
                render={({ field }) => (
                  <RHFSelect
                    value={field.value || (OWNER_SENTINEL as never)}
                    onChange={(v) => field.onChange(v === OWNER_SENTINEL ? "" : v)}
                    placeholder="انتخاب مالک"
                    options={[
                      { value: OWNER_SENTINEL, label: "—" },
                      ...ownerOptions,
                    ]}
                  />
                )}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setOwnerDialogOpen(true)}
              aria-label="افزودن مالک جدید"
              title="افزودن مالک جدید"
            >
              <UserPlusIcon />
            </Button>
          </div>
        </Field>
        <Field label="مشاور" error={errors.consultantId?.message}>
          <Controller
            control={control}
            name="consultantId"
            render={({ field }) => (
              <RHFSelect
                value={field.value || (CONSULTANT_SENTINEL as never)}
                onChange={(v) =>
                  field.onChange(v === CONSULTANT_SENTINEL ? "" : v)
                }
                placeholder="انتخاب مشاور"
                options={[
                  { value: CONSULTANT_SENTINEL, label: "—" },
                  ...consultantOptions,
                ]}
              />
            )}
          />
        </Field>
      </div>

      {/* Coordinates */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label>مختصات (عرض، طول جغرافیایی)</Label>
          <Button
            type="button"
            variant={pickerOpen ? "secondary" : "outline"}
            size="sm"
            onClick={() => setPickerOpen((v) => !v)}
            aria-pressed={pickerOpen}
            aria-label="انتخاب موقعیت از روی نقشه"
          >
            <MapPinIcon />
            {pickerOpen ? "بستن نقشه" : "انتخاب از روی نقشه"}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="relative">
            <MapPinIcon className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="number"
              step="any"
              min={-90}
              max={90}
              placeholder="عرض جغرافیایی"
              className="pl-8"
              value={coordinates?.lat ?? ""}
              onChange={(e) =>
                setValue(
                  "coordinates",
                  {
                    lat: Number(e.target.value),
                    lng: coordinates?.lng ?? 0,
                  },
                  { shouldDirty: true, shouldValidate: true },
                )
              }
            />
          </div>
          <Input
            type="number"
            step="any"
            min={-180}
            max={180}
            placeholder="طول جغرافیایی"
            value={coordinates?.lng ?? ""}
            onChange={(e) =>
              setValue(
                "coordinates",
                {
                  lat: coordinates?.lat ?? 0,
                  lng: Number(e.target.value),
                },
                { shouldDirty: true, shouldValidate: true },
              )
            }
          />
        </div>

        {errors.coordinates?.message ? (
          <p className="text-xs font-medium text-destructive">
            {errors.coordinates.message}
          </p>
        ) : null}

        {pickerOpen ? (
          <div className="h-64 w-full overflow-hidden rounded-lg border border-border/60">
            <LocationPicker
              value={coordinates ?? null}
              onChange={(coords) =>
                setValue("coordinates", coords, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            />
          </div>
        ) : null}
      </div>

      {/* Images */}
      <div className="space-y-1.5">
        <Label>تصاویر ملک</Label>
        <PropertyImageUpload
          images={imageMeta}
          onChange={handleImagesChange}
          disabled={busy}
        />
        {errors.images?.message ? (
          <p className="text-xs font-medium text-destructive">
            {errors.images.message}
          </p>
        ) : null}
      </div>

      {/* Description */}
      <Field
        label="توضیحات"
        htmlFor="description"
        error={errors.description?.message}
      >
        <Textarea
          id="description"
          rows={3}
          placeholder="جزئیات تکمیلی درباره این ملک…"
          {...register("description")}
        />
      </Field>

      {/* Actions */}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="submit" disabled={busy}>
          {busy ? <Loader2Icon className="animate-spin" /> : null}
          {submitLabel ?? (isEdit ? "ذخیره تغییرات" : "ایجاد ملک")}
        </Button>
      </div>
    </form>

    {/* Inline "create owner" — rendered as a sibling of the property form so
        we never nest <form> elements. base-ui portals the popup to the body,
        letting it layer above the property dialog. */}
    <Dialog open={ownerDialogOpen} onOpenChange={setOwnerDialogOpen}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>افزودن مالک جدید</DialogTitle>
          <DialogDescription>
            ابتدا اطلاعات مالک را ثبت کنید؛ پس از ذخیره به‌صورت خودکار انتخاب شده و به فرم ملک بازمی‌گردید.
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
