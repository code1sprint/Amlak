"use client";

/**
 * AMLAK CRM — Multi-step Property Wizard
 * --------------------------------------
 * Create/edit property flow with standard 6 steps or participation branch.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  type FieldErrors,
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
  FileOwnership,
  type Customer,
  type Property,
  type User,
} from "@/types";
import { usePropertyStore } from "@/store/property-store";
import { useArchiveStore } from "@/store/archive-store";
import { useUserStore } from "@/store/user-store";
import { uploadPropertyImages, checkPropertyCodeAvailable } from "@/services/property-service";
import { resolveMediaUrl } from "@/utils/media";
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

const FIELD_LABELS: Partial<Record<string, string>> = {
  dealType: "نوع معامله",
  title: "عنوان ملک",
  code: "کد ملک",
  propertyType: "نوع ملک",
  province: "استان",
  city: "شهر",
  floor: "طبقه این واحد",
  buildingAge: "سن بنا",
  price: "قیمت کل",
  ownerName: "نام مالک",
  ownerMobile: "شماره موبایل مالک",
};

function toastRequiredFields(labels: string[]) {
  const unique = [...new Set(labels.filter(Boolean))];
  if (unique.length === 0) {
    toast.error("لطفاً فیلدهای اجباری را تکمیل کنید");
    return;
  }
  toast.error(
    <span className="leading-relaxed">
      لطفاً این فیلدها را تکمیل کنید:{" "}
      <span className="font-semibold text-amber-300">{unique.join("، ")}</span>
    </span>,
  );
}

function labelsFromErrors(errors: FieldErrors<PropertyFormValues>): string[] {
  const labels: string[] = [];
  for (const key of Object.keys(FIELD_LABELS)) {
    const err = errors[key as keyof FieldErrors<PropertyFormValues>];
    if (err && typeof err === "object" && "message" in err && err.message) {
      labels.push(FIELD_LABELS[key]!);
    }
  }
  return labels;
}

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
  const [checkingCode, setCheckingCode] = React.useState(false);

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
    setError,
    getFieldState,
    reset,
    formState: { isSubmitting, errors },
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

  // Default primary consultant to the signed-in user on create.
  React.useEffect(() => {
    if (property?.id || !currentUser?.id) return;
    if (watch("consultantId")) return;
    setValue("consultantId", currentUser.id, { shouldDirty: false });
    if (watch("fileOwnership") === FileOwnership.AGENCY) {
      const followers = watch("followerIds") ?? [];
      if (!followers.includes(currentUser.id)) {
        setValue("followerIds", [...followers, currentUser.id], {
          shouldDirty: false,
        });
      }
    }
  }, [property?.id, currentUser?.id, setValue, watch]);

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

  const collectMissing = (fields: Path<PropertyFormValues>[]) => {
    const missing: string[] = [];
    for (const field of fields) {
      const { error } = getFieldState(field, form.formState);
      if (error) {
        missing.push(FIELD_LABELS[field] ?? field);
      }
    }
    return missing;
  };

  const validateStep = async (): Promise<{
    ok: boolean;
    missing: string[];
    duplicateCode?: boolean;
  }> => {
    const fields = stepFields[step] ?? [];
    if (isParticipation && step === 1) {
      const okCity = await trigger(["city"] as Path<PropertyFormValues>[]);
      return {
        ok: okCity,
        missing: okCity ? [] : collectMissing(["city"]),
      };
    }
    if (isParticipation && step === 2) {
      const ownersList = watch("participation.owners") ?? [];
      const missing: string[] = [];
      if (ownersList.length === 0) {
        missing.push("مالکین");
      } else {
        if (ownersList.some((o) => !o.name?.trim())) missing.push("نام مالک");
        if (ownersList.some((o) => !o.phone?.trim())) {
          missing.push("شماره تماس مالک");
        }
      }
      if (missing.length > 0) {
        return { ok: false, missing };
      }
      return { ok: true, missing: [] };
    }
    if (!isParticipation && step === 1) {
      const stepFieldsList = [
        "province",
        "city",
        "floor",
        "buildingAge",
      ] as Path<PropertyFormValues>[];
      const ok = await trigger(stepFieldsList);
      return { ok, missing: ok ? [] : collectMissing(stepFieldsList) };
    }
    if (!isParticipation && step === 2) {
      const negotiable = watch("priceNegotiable");
      if (!negotiable && watch("dealType") !== DealType.RENT) {
        const ok = await trigger(["price"] as Path<PropertyFormValues>[]);
        return { ok, missing: ok ? [] : collectMissing(["price"]) };
      }
      return { ok: true, missing: [] };
    }
    if (!isParticipation && step === 5) {
      const stepFieldsList = [
        "ownerName",
        "ownerMobile",
      ] as Path<PropertyFormValues>[];
      const ok = await trigger(stepFieldsList);
      const missing = ok ? [] : collectMissing(stepFieldsList);
      if (!watch("ownerMobile")?.trim() && !watch("ownerId")?.trim()) {
        if (!missing.includes(FIELD_LABELS.ownerMobile!)) {
          missing.push(FIELD_LABELS.ownerMobile!);
        }
        return { ok: false, missing };
      }
      return { ok: missing.length === 0, missing };
    }
    if (step === 0) {
      const stepFieldsList = (
        isParticipation
          ? (["dealType", "title", "code"] as const)
          : (["dealType", "title", "code", "propertyType"] as const)
      ) as Path<PropertyFormValues>[];
      const ok = await trigger(stepFieldsList);
      const missing = ok ? [] : collectMissing(stepFieldsList);
      if (!isParticipation && !watch("propertyType")) {
        setError("propertyType", {
          type: "manual",
          message: "نوع ملک الزامی است",
        });
        if (!missing.includes(FIELD_LABELS.propertyType!)) {
          missing.push(FIELD_LABELS.propertyType!);
        }
      }

      const code = watch("code")?.trim() ?? "";
      if (code && code !== "P-") {
        setCheckingCode(true);
        try {
          const result = await checkPropertyCodeAvailable(code, property?.id);
          if (!result.available) {
            const suggestion = result.suggestion?.trim();
            if (suggestion) {
              setValue("code", suggestion, {
                shouldDirty: true,
                shouldValidate: true,
              });
              setError("code", {
                type: "manual",
                message: `کد «${code}» تکراری بود؛ به «${suggestion}» تغییر کرد`,
              });
              toast.error(
                <span className="leading-relaxed">
                  کد ملک{" "}
                  <span className="font-semibold text-amber-300">{code}</span>{" "}
                  تکراری است؛ کد{" "}
                  <span className="font-semibold text-amber-300">
                    {suggestion}
                  </span>{" "}
                  جایگزین شد — در صورت تمایل تغییر دهید
                </span>,
              );
            } else {
              setError("code", {
                type: "manual",
                message: "این کد ملک قبلاً ثبت شده است؛ لطفاً تغییر دهید",
              });
              toast.error(
                <span className="leading-relaxed">
                  کد ملک تکراری است؛ لطفاً{" "}
                  <span className="font-semibold text-amber-300">کد ملک</span> را
                  تغییر دهید
                </span>,
              );
            }
            if (!missing.includes(FIELD_LABELS.code!)) {
              missing.push(FIELD_LABELS.code!);
            }
            return { ok: false, missing, duplicateCode: true };
          }
        } catch {
          toast.error("بررسی یکتایی کد ملک ناموفق بود؛ دوباره تلاش کنید");
          return {
            ok: false,
            missing: missing.length ? missing : [FIELD_LABELS.code!],
            duplicateCode: true,
          };
        } finally {
          setCheckingCode(false);
        }
      }

      if (missing.length > 0) {
        return { ok: false, missing };
      }
      return { ok: true, missing: [] };
    }
    void fields;
    return { ok: true, missing: [] };
  };

  const goNext = async () => {
    const { ok, missing, duplicateCode } = await validateStep();
    if (!ok) {
      if (!duplicateCode) {
        toastRequiredFields(missing);
      }
      return;
    }
    setStep((s) => Math.min(s + 1, stepLabels.length - 1));
  };

  const goPrev = () => setStep((s) => Math.max(s - 1, 0));

  const onSubmit = async (values: PropertyFormValues) => {
    // Re-validate critical fields before final submit
    if (!isParticipation) {
      const requiredFields = [
        "title",
        "dealType",
        "propertyType",
        "province",
        "city",
        "floor",
        "buildingAge",
        "ownerName",
      ] as Path<PropertyFormValues>[];
      const ok = await trigger([...requiredFields, "ownerMobile"] as Path<PropertyFormValues>[]);
      const missing = collectMissing(requiredFields);
      if (!values.ownerMobile?.trim() && !values.ownerId?.trim()) {
        missing.push(FIELD_LABELS.ownerMobile!);
      }
      if (
        !values.priceNegotiable &&
        values.dealType !== DealType.RENT &&
        (values.price === undefined || values.price === null)
      ) {
        missing.push(FIELD_LABELS.price!);
      }
      if (!ok || missing.length > 0) {
        toastRequiredFields(missing);
        return;
      }
    } else {
      const missing: string[] = [];
      if (!values.city) missing.push(FIELD_LABELS.city!);
      const ownersList = values.participation?.owners ?? [];
      if (
        ownersList.length === 0 ||
        ownersList.some((o) => !o.name?.trim())
      ) {
        missing.push("نام مالک");
      }
      if (
        ownersList.length === 0 ||
        ownersList.some((o) => !o.phone?.trim())
      ) {
        missing.push("شماره تماس مالک");
      }
      if (missing.length > 0) {
        toastRequiredFields(missing);
        return;
      }
    }

    const payload = formValuesToCreateInput(values);
    if (!payload.consultantId && currentUser?.id) {
      payload.consultantId = currentUser.id;
    }
    // Enforce ownership ↔ confidential mutual exclusion client-side (backend also normalizes).
    if (payload.isConfidential) {
      payload.fileOwnership = FileOwnership.CONSULTANT;
      payload.followerIds = [];
    } else if (payload.fileOwnership === FileOwnership.AGENCY) {
      payload.isConfidential = false;
      const team = new Set(payload.followerIds ?? []);
      if (payload.consultantId) team.add(payload.consultantId);
      payload.followerIds = [...team];
    } else {
      payload.followerIds = [];
    }

    try {
      // Upload newly picked files to API, keep already-remote URLs.
      const existingUrls = imageMeta
        .filter((i) => !i.file)
        .map((i) => i.url)
        .filter((u) => u && !u.startsWith("data:"));
      const newFiles = imageMeta
        .map((i) => i.file)
        .filter((f): f is File => Boolean(f));

      let uploadedUrls: string[] = [];
      if (newFiles.length > 0) {
        uploadedUrls = await uploadPropertyImages(newFiles);
      }
      payload.images = [...existingUrls, ...uploadedUrls];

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
          const archivedMeta = newImages.map((img, idx) => ({
            ...img,
            url: resolveMediaUrl(uploadedUrls[idx] ?? img.url) ?? img.url,
          }));
          await persistImagesToArchive(archivedMeta, saved);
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

  const busy = isSubmitting || archiving || checkingCode;
  const isLast = step === stepLabels.length - 1;

  return (
    <div className={cn("space-y-6", className)}>
      <WizardStepper
        steps={stepLabels}
        current={step}
        onStepSelect={isEdit ? setStep : undefined}
      />

      <form
        onSubmit={handleSubmit(onSubmit, (formErrors) => {
          toastRequiredFields(labelsFromErrors(formErrors));
          // Jump toward first failing standard step when possible
          if (!isParticipation) {
            if (formErrors.dealType || formErrors.title || formErrors.code || formErrors.propertyType) setStep(0);
            else if (
              formErrors.province ||
              formErrors.city ||
              formErrors.floor ||
              formErrors.buildingAge
            )
              setStep(1);
            else if (formErrors.price) setStep(2);
            else if (formErrors.ownerName || formErrors.ownerMobile) setStep(5);
          }
        })}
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
            currentUserId={currentUser?.id}
            canFullManage={!isEdit || property?.canFullManage !== false}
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
                {checkingCode ? <Loader2Icon className="animate-spin" /> : null}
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
