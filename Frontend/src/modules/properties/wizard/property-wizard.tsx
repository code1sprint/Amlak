"use client";

/**
 * AMLAK CRM — Multi-step Property Wizard
 * --------------------------------------
 * Create/edit property flow with standard 6 steps or participation branch.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  type Resolver,
  useForm,
  type Path,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon, ArrowRightIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";

import {
  ArchiveCategory,
  DealType,
  type Customer,
  type Property,
  type User,
} from "@/types";
import { usePropertyStore } from "@/store/property-store";
import { useArchiveStore } from "@/store/archive-store";
import { useUserStore } from "@/store/user-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  PropertyImageUpload,
  urlsToPropertyImages,
  type PropertyImage,
} from "@/modules/properties/property-image-upload";
import {
  PARTICIPATION_STEP_FIELDS,
  PARTICIPATION_STEP_LABELS,
  STANDARD_STEP_FIELDS,
  STANDARD_STEP_LABELS,
  formValuesToCreateInput,
  propertyDefaultValues,
  propertyToFormValues,
  propertyWizardSchema,
  type PropertyFormValues,
} from "@/modules/properties/property-schema";
import { WizardStepper } from "./wizard-stepper";
import { BasicInfoStep } from "./steps/basic-info-step";
import { LocationStep } from "./steps/location-step";
import { PricingStep } from "./steps/pricing-step";
import { DetailsStep } from "./steps/details-step";
import { AmenitiesStep } from "./steps/amenities-step";
import { OwnerGalleryStep } from "./steps/owner-gallery-step";
import {
  ParticipationLocationStep,
  ParticipationOwnersStep,
} from "./steps/participation/participation-location-step";
import {
  ParticipationFinalizeStep,
  ParticipationTermsStep,
} from "./steps/participation/participation-terms-step";

export interface PropertyWizardProps {
  property?: Pick<Property, "id"> & Partial<Property>;
  owners?: Customer[];
  consultants?: User[];
  onSuccess?: (property: Property) => void;
  className?: string;
}

export function PropertyWizard({
  property,
  owners: initialOwners = [],
  consultants = [],
  onSuccess,
  className,
}: PropertyWizardProps) {
  const router = useRouter();
  const isEdit = Boolean(property?.id);
  const createProperty = usePropertyStore((s) => s.createProperty);
  const updateProperty = usePropertyStore((s) => s.updateProperty);
  const uploadArchiveItem = useArchiveStore((s) => s.uploadItem);
  const currentUser = useUserStore((s) => s.currentUser);

  const [step, setStep] = React.useState(0);
  const [owners, setOwners] = React.useState(initialOwners);
  const [archiving, setArchiving] = React.useState(false);

  React.useEffect(() => {
    setOwners(initialOwners);
  }, [initialOwners]);

  const resolver = zodResolver(
    propertyWizardSchema,
  ) as unknown as Resolver<PropertyFormValues>;

  const form = useForm<PropertyFormValues>({
    resolver,
    defaultValues: property
      ? propertyToFormValues(property)
      : propertyDefaultValues,
    mode: "onTouched",
  });

  const {
    handleSubmit,
    trigger,
    watch,
    setValue,
    reset,
    formState: { isSubmitting },
  } = form;

  const [imageMeta, setImageMeta] = React.useState<PropertyImage[]>(() =>
    property?.images?.length ? urlsToPropertyImages(property.images) : [],
  );

  React.useEffect(() => {
    reset(property ? propertyToFormValues(property) : propertyDefaultValues);
    setImageMeta(
      property?.images?.length ? urlsToPropertyImages(property.images) : [],
    );
    setStep(0);
  }, [property, reset]);

  const dealType = watch("dealType");
  const isParticipation = dealType === DealType.PARTICIPATION;
  const stepLabels = isParticipation
    ? PARTICIPATION_STEP_LABELS
    : STANDARD_STEP_LABELS;
  const stepFields = isParticipation
    ? PARTICIPATION_STEP_FIELDS
    : STANDARD_STEP_FIELDS;

  React.useEffect(() => {
    setStep((s) => Math.min(s, stepLabels.length - 1));
  }, [isParticipation, stepLabels.length]);

  const handleImagesChange = (next: PropertyImage[]) => {
    setImageMeta(next);
    setValue(
      "images",
      next.map((i) => i.url),
      { shouldDirty: true, shouldValidate: true },
    );
    const cover = watch("coverImageIndex") ?? 0;
    if (cover >= next.length) {
      setValue("coverImageIndex", 0, { shouldDirty: true });
    }
  };

  const persistImagesToArchive = async (
    images: PropertyImage[],
    saved: Property,
  ) => {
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

  const validateStep = async () => {
    const fields = stepFields[step] ?? [];
    if (isParticipation && step === 1) {
      const okCity = await trigger(["city", "district"] as Path<PropertyFormValues>[]);
      if (!okCity) return false;
    }
    if (isParticipation && step === 2) {
      const ownersList = watch("participation.owners") ?? [];
      if (
        ownersList.length === 0 ||
        ownersList.some((o) => !o.name?.trim() || !o.phone?.trim())
      ) {
        toast.error("حداقل یک مالک با نام و شماره تماس الزامی است");
        return false;
      }
    }
    if (!isParticipation && step === 1) {
      return trigger([
        "province",
        "city",
        "district",
        "floor",
        "buildingAge",
      ] as Path<PropertyFormValues>[]);
    }
    if (!isParticipation && step === 2) {
      const negotiable = watch("priceNegotiable");
      if (!negotiable && watch("dealType") !== DealType.RENT) {
        return trigger(["price"] as Path<PropertyFormValues>[]);
      }
      return true;
    }
    if (!isParticipation && step === 5) {
      return trigger([
        "ownerName",
        "ownerMobile",
      ] as Path<PropertyFormValues>[]);
    }
    if (step === 0) {
      return trigger(["dealType", "title", "code"] as Path<PropertyFormValues>[]);
    }
    // Soft-trigger remaining fields without blocking on optional ones
    void fields;
    return true;
  };

  const goNext = async () => {
    const ok = await validateStep();
    if (!ok) {
      toast.error("لطفاً فیلدهای اجباری این مرحله را تکمیل کنید");
      return;
    }
    setStep((s) => Math.min(s + 1, stepLabels.length - 1));
  };

  const goPrev = () => setStep((s) => Math.max(s - 1, 0));

  const onSubmit = async (values: PropertyFormValues) => {
    // Re-validate critical fields before final submit
    if (!isParticipation) {
      const ok = await trigger([
        "title",
        "dealType",
        "province",
        "city",
        "district",
        "floor",
        "buildingAge",
        "ownerName",
        "ownerMobile",
      ] as Path<PropertyFormValues>[]);
      if (!ok && !values.priceNegotiable) {
        const priceOk = values.priceNegotiable || values.price !== undefined;
        if (!priceOk) {
          toast.error("لطفاً فیلدهای اجباری را تکمیل کنید");
          return;
        }
      }
      if (!ok) {
        toast.error("لطفاً فیلدهای اجباری را تکمیل کنید");
        return;
      }
    } else {
      const ownersList = values.participation?.owners ?? [];
      if (
        !values.city ||
        !values.district ||
        ownersList.some((o) => !o.name?.trim() || !o.phone?.trim())
      ) {
        toast.error("لطفاً فیلدهای اجباری مشارکت را تکمیل کنید");
        return;
      }
    }

    const payload = formValuesToCreateInput(values);
    try {
      const saved =
        isEdit && property?.id
          ? await updateProperty(property.id, payload)
          : await createProperty(payload);

      toast.success(
        isEdit ? "ملک با موفقیت به‌روزرسانی شد" : "ملک با موفقیت ایجاد شد",
      );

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
      router.push(`/properties/${saved.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ذخیره ملک ناموفق بود");
    }
  };

  const busy = isSubmitting || archiving;
  const isLast = step === stepLabels.length - 1;

  return (
    <div className={cn("space-y-6", className)}>
      <WizardStepper steps={stepLabels} current={step} />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-xl border border-border/60 bg-card p-4 sm:p-6"
        noValidate
      >
        {step === 0 ? <BasicInfoStep form={form} /> : null}

        {!isParticipation && step === 1 ? <LocationStep form={form} /> : null}
        {!isParticipation && step === 2 ? <PricingStep form={form} /> : null}
        {!isParticipation && step === 3 ? <DetailsStep form={form} /> : null}
        {!isParticipation && step === 4 ? <AmenitiesStep form={form} /> : null}
        {!isParticipation && step === 5 ? (
          <OwnerGalleryStep
            form={form}
            owners={owners}
            consultants={consultants}
            onOwnersChange={setOwners}
            imageMeta={imageMeta}
            onImagesChange={handleImagesChange}
            busy={busy}
          />
        ) : null}

        {isParticipation && step === 1 ? (
          <ParticipationLocationStep form={form} />
        ) : null}
        {isParticipation && step === 2 ? (
          <ParticipationOwnersStep form={form} />
        ) : null}
        {isParticipation && step === 3 ? (
          <ParticipationTermsStep form={form} />
        ) : null}
        {isParticipation && step === 4 ? (
          <div className="space-y-6">
            <ParticipationFinalizeStep form={form} />
            <div className="space-y-2">
              <p className="text-sm font-medium">تصاویر / مدارک تصویری</p>
              <PropertyImageUpload
                images={imageMeta}
                onChange={handleImagesChange}
                disabled={busy}
              />
            </div>
          </div>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={goPrev}
            disabled={step === 0 || busy}
          >
            <ArrowRightIcon />
            قبلی
          </Button>

          <div className="flex gap-2">
            {!isLast ? (
              <Button type="button" onClick={() => void goNext()} disabled={busy}>
                بعدی
                <ArrowLeftIcon />
              </Button>
            ) : (
              <Button type="submit" disabled={busy}>
                {busy ? <Loader2Icon className="animate-spin" /> : null}
                {isEdit ? "ذخیره تغییرات" : "ثبت ملک"}
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
