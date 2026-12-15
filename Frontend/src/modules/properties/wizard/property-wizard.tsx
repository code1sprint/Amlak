"use client";

/**
 * AMLAK CRM — Multi-step Property Wizard
 * --------------------------------------
 * Create/edit property flow with standard 6 steps or participation branch.
 */

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  type FieldErrors,
  type Resolver,
  useForm,
  type Path,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon, ArrowRightIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { formatJalaliDateTime, toPersianDigits } from "@/lib/jalali";
import { revokePreviewUrl } from "@/lib/image";
import { calculatePropertyCompleteness } from "@/modules/properties/property-completeness";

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
import { uploadPropertyImages, checkPropertyCodeAvailable, getNextPropertyCode } from "@/services/property-service";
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
  standardStep0Fields,
  standardStep1Fields,
  standardStep3Fields,
  standardStep4Fields,
  type PropertyFormValues,
} from "@/modules/properties/property-schema";
import { deedStatusesFieldLabel, isHouseOrVilla, isIndustrial, isShop } from "@/constants";
import {
  clearWizardDraft,
  isMeaningfulDraft,
  loadWizardDraft,
  peekWizardDraft,
  saveWizardDraft,
  type WizardDraftPeek,
} from "./wizard-draft";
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
  listingMode: "وضعیت فایل",
  title: "عنوان ملک",
  code: "کد ملک",
  propertyType: "نوع ملک",
  usageType: "کاربری اصلی",
  additionalUsageTypes: "کاربری‌های دیگر",
  usageSections: "جزئیات کاربری بخش‌ها",
  area: "متراژ",
  landArea: "متراژ زمین",
  shopFrontage: "عرض دهنه",
  shopFloor: "طبقه مغازه",
  shopPlacement: "موقعیت مغازه",
  villaStructureType: "نوع ویلا / سازه",
  villaPosition: "موقعیت ملک",
  landWidth: "عرض ملک",
  landDepth: "طول / عمق ملک",
  passageWidth: "عرض گذر",
  buildingDensity: "تراکم ساخت",
  occupancyRatio: "سطح اشغال",
  allowedFloors: "طبقات مجاز ساخت",
  landPlacement: "موقعیت قرارگیری",
  landUseType: "کاربری طبق طرح",
  landSuitabilities: "مناسب برای",
  constructionPermit: "وضعیت مجوز ساخت",
  existingBuildingArea: "متراژ بنای موجود",
  municipalCorrectionArea: "متراژ اصلاحی",
  hasMunicipalCorrection: "اصلاحی شهرداری",
  hasThreePhasePower: "برق سه‌فاز",
  industrialStructureType: "نوع سازه صنعتی",
  ceilingHeight: "ارتفاع سقف",
  powerAmperage: "آمپر برق",
  commercialGroundFloor: "همکف تجاری",
  requiredParkingCount: "تعداد پارکینگ مورد نیاز",
  rooms: "تعداد خواب",
  masterRooms: "نوع خواب",
  province: "استان",
  city: "شهر",
  district: "محدوده / منطقه",
  street: "خیابان",
  alley: "کوچه",
  plaque: "پلاک",
  unitNumber: "شماره واحد",
  buildingFloors: "تعداد طبقات ساختمان",
  unitsPerFloor: "واحد در هر طبقه",
  floor: "طبقه این واحد",
  buildingAge: "سال ساخت",
  fullAddress: "آدرس کامل",
  coordinates: "موقعیت روی نقشه",
  projectName: "نام پروژه",
  developerName: "سازنده",
  projectPhase: "فاز / بلوک",
  unitUnassigned: "واحد تخصیص‌نیافته",
  expectedDeliveryJalali: "سال تحویل تقریبی",
  expectedDeliverySeason: "فصل تحویل",
  constructionProgress: "مرحله ساخت",
  progressPercent: "درصد پیشرفت",
  downPayment: "بیعانه",
  installmentCount: "تعداد اقساط",
  installmentAmount: "مبلغ هر قسط",
  deliveryPayment: "مبلغ زمان تحویل",
  preSaleContractStatus: "وضعیت قرارداد پیش‌فروش",
  hasBuildingPermit: "پروانه ساخت",
  price: "قیمت کل",
  pricePerMeter: "قیمت هر متر",
  mortgage: "رهن",
  rent: "اجاره ماهانه",
  rentContractType: "نوع قرارداد اجاره",
  vacancyStatus: "وضعیت تخلیه",
  leaseDuration: "مدت قرارداد",
  furnishing: "مبله",
  rentConvertible: "قابلیت تبدیل رهن و اجاره",
  conversionRate: "نرخ تبدیل رهن و اجاره",
  monthlyCharge: "شارژ ماهانه",
  rentPaymentDue: "موعد پرداخت اجاره",
  petsAllowed: "حیوان خانگی",
  utilitiesPayer: "پرداخت‌کننده قبوض",
  paymentCash: "روش پرداخت",
  priceNotes: "توضیح قیمت",
  architectureStyle: "دیزاین داخلی",
  parkingType: "نوع پارکینگ",
  facadeMaterial: "متریال نما",
  flooringType: "کفپوش",
  cabinetType: "نوع کابینت",
  elevatorType: "نوع آسانسور",
  guardName: "نام نگهبان",
  guardPhone: "شماره تماس نگهبان",
  propertyCondition: "وضعیت کلی ملک",
  unitPosition: "موقعیت واحد",
  orientation: "جهت ملک",
  shopTenure: "نوع حق",
  shopOccupancy: "وضعیت کسب",
  commercialRentSubject: "موضوع اجاره",
  deedStatuses: "وضعیت سند",
  deliveryStatus: "وضعیت تحویل",
  amenities: "امکانات",
  ownerName: "نام مالک",
  ownerMobile: "شماره موبایل مالک",
  introductionMethod: "طریقه معرفی ملک",
  publicNotes: "توضیحات عمومی",
  images: "تصاویر ملک",
  "participation.fileRange": "رانج / محدوده فایل",
  "participation.neighborhood": "محله",
  "participation.street": "خیابان",
  "participation.alley": "کوچه",
  "participation.plaque": "پلاک",
  "participation.landArea": "متراژ زمین",
  "participation.landFrontage": "بر ملک",
  "participation.landPosition": "موقعیت زمین",
  "participation.currentUsage": "کاربری فعلی",
  "participation.ownershipModel": "مدل مالکیت",
  "participation.owners": "اطلاعات مالکین",
  "participation.permitStatus": "وضعیت دستور نقشه / پروانه",
  "participation.allowedFloors": "تعداد طبقات مجاز",
  "participation.allowedDensity": "تراکم مجاز",
  "participation.occupancyRatio": "سطح اشغال",
  "participation.buildableUnits": "تعداد واحد قابل احداث",
  "participation.approxUsefulArea": "متراژ مفید تقریبی",
  "participation.ownersSharePercent": "درصد سهم مالکین",
  "participation.builderSharePercent": "درصد سهم سازنده",
  "participation.totalBlaavaz": "مبلغ بلاعوض کل",
  "participation.valuationAddendum": "متمم ارزش‌گذاری",
  "participation.buildProposalTime": "مدت ساخت پیشنهادی",
  "participation.expectedMaterialCost": "هزینه ساخت هر متر",
  "participation.proposedContractType": "نوع قرارداد پیشنهادی",
  "participation.consultantNotes": "یادداشت کارشناس",
  "participation.documents": "مدارک تحویلی",
  "participation.giftSuite": "سوئیت هدیه",
};

function resolveFieldLabel(
  key: string,
  propertyType?: PropertyFormValues["propertyType"],
): string {
  if (key === "deedStatuses") return deedStatusesFieldLabel(propertyType);
  return FIELD_LABELS[key] ?? key;
}

function mapPropertySaveError(err: unknown): string {
  const message = err instanceof Error ? err.message : "";
  const map: Record<string, string> = {
    "owner mobile does not match":
      "شماره واردشده با شماره ثبت‌شده مالک هم‌خوان نیست",
    "ownerMobile is required": "شماره موبایل مالک الزامی است",
    "ownerName is required": "نام مالک الزامی است",
    "owner customer not found": "مالک انتخاب‌شده یافت نشد",
    "invalid mobile number": "شماره موبایل معتبر نیست",
    "title is required": "عنوان ملک الزامی است",
    "area is required": "متراژ الزامی است",
    "city is required": "شهر الزامی است",
    "district is required": "محدوده / منطقه الزامی است",
    "price or pricePerMeter is required": "قیمت کل یا قیمت هر متر الزامی است",
    "at least one payment method is required": "حداقل یک روش پرداخت الزامی است",
    "at least one image is required": "حداقل یک تصویر الزامی است",
  };
  if (message && map[message]) return map[message];
  return message || "ذخیره ملک ناموفق بود";
}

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

function isPersistedImageUrl(url: string): boolean {
  return Boolean(url) && !url.startsWith("data:") && !url.startsWith("blob:");
}

/** Keep gallery order (and cover) instead of appending new uploads at the end. */
function finalizeGalleryUrls(
  images: PropertyImage[],
  uploadedUrls: string[],
  coverIndex: number,
): { urls: string[]; coverImageIndex: number } {
  const urls: string[] = [];
  let uploadCursor = 0;
  let coverUrl: string | undefined;

  images.forEach((img, index) => {
    const url = img.file
      ? (uploadedUrls[uploadCursor++] ?? "")
      : isPersistedImageUrl(img.url)
        ? img.url
        : "";
    if (!url) return;
    if (index === coverIndex) coverUrl = url;
    urls.push(url);
  });

  const nextCover = coverUrl ? urls.indexOf(coverUrl) : 0;
  return {
    urls,
    coverImageIndex: nextCover >= 0 ? nextCover : 0,
  };
}

export function getNestedError(
  errors: Record<string, unknown>,
  path: string,
): unknown {
  const parts = path.split(".");
  let current: unknown = errors;
  for (const part of parts) {
    if (!current || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

export function labelsFromErrors(
  errors: FieldErrors<PropertyFormValues>,
  propertyType?: PropertyFormValues["propertyType"],
  allowedFields?: readonly (string | Path<PropertyFormValues>)[],
): string[] {
  const labels: string[] = [];
  const errorsObj = errors as unknown as Record<string, unknown>;
  const allowedSet = allowedFields
    ? new Set<string>(allowedFields.map(String))
    : null;
  for (const key of Object.keys(FIELD_LABELS)) {
    if (allowedSet && !allowedSet.has(key)) continue;
    const err = getNestedError(errorsObj, key);
    if (err && typeof err === "object") {
      if ("message" in err && err.message) {
        const label = resolveFieldLabel(key, propertyType);
        if (!labels.includes(label)) labels.push(label);
      } else if (Array.isArray(err) && err.some(Boolean)) {
        const label = resolveFieldLabel(key, propertyType);
        if (!labels.includes(label)) labels.push(label);
      }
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
  const searchParams = useSearchParams();
  const isEdit = Boolean(property?.id);
  const createProperty = usePropertyStore((s) => s.createProperty);
  const updateProperty = usePropertyStore((s) => s.updateProperty);
  const uploadArchiveItem = useArchiveStore((s) => s.uploadItem);
  const currentUser = useUserStore((s) => s.currentUser);

  const [step, setStep] = React.useState(0);

  React.useEffect(() => {
    const s = searchParams?.get("step");
    if (s !== null && s !== undefined) {
      const parsed = parseInt(s, 10);
      if (!Number.isNaN(parsed) && parsed >= 0) {
        setStep(parsed);
      }
    }
  }, [searchParams]);
  const [owners, setOwners] = React.useState(initialOwners);
  const [archiving, setArchiving] = React.useState(false);
  const [checkingCode, setCheckingCode] = React.useState(false);
  const [pendingDraft, setPendingDraft] = React.useState<WizardDraftPeek | null>(
    null,
  );
  const [draftDecision, setDraftDecision] = React.useState<
    "loading" | "pending" | "none" | "resumed" | "discarded"
  >("loading");
  const [draftSaveState, setDraftSaveState] = React.useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const holdDraftFieldsRef = React.useRef(false);
  const suppressDraftRef = React.useRef(false);
  const draftTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const quotaWarnedRef = React.useRef(false);
  const imagesWarnedRef = React.useRef(false);
  const advancingRef = React.useRef(false);
  const skipStepScrollRef = React.useRef(true);
  const wizardTopRef = React.useRef<HTMLDivElement>(null);
  const [restoringDraft, setRestoringDraft] = React.useState(false);

  React.useEffect(() => {
    setOwners(initialOwners);
  }, [initialOwners]);

  // Reset scroll when the step changes so mobile users see the start of the new step.
  // Dashboard shell may scroll on `main`, `window`, or another overflow ancestor — reset all.
  React.useLayoutEffect(() => {
    if (skipStepScrollRef.current) {
      skipStepScrollRef.current = false;
      return;
    }

    const resetScroll = () => {
      const active = document.activeElement;
      if (active instanceof HTMLElement) active.blur();

      const anchor = wizardTopRef.current;
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;

      let node: HTMLElement | null = anchor;
      while (node) {
        if (node.scrollTop) node.scrollTop = 0;
        node = node.parentElement;
      }

      document.querySelectorAll("main").forEach((el) => {
        if (el instanceof HTMLElement) el.scrollTop = 0;
      });

      anchor?.scrollIntoView({ block: "start", behavior: "auto" });
    };

    resetScroll();
    // Re-run after paint: new step height / focused "Next" button can re-scroll on mobile.
    const raf = window.requestAnimationFrame(() => {
      resetScroll();
      window.requestAnimationFrame(resetScroll);
    });
    const timer = window.setTimeout(resetScroll, 50);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [step]);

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
    register,
    trigger,
    watch,
    setValue,
    getValues,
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

  // Auto-assign next sequential code on create (field is read-only).
  React.useEffect(() => {
    if (isEdit) return;
    let cancelled = false;
    void getNextPropertyCode().then((code) => {
      if (cancelled || !code || holdDraftFieldsRef.current) return;
      setValue("code", code, { shouldDirty: false, shouldValidate: true });
    });
    return () => {
      cancelled = true;
    };
  }, [isEdit, property, setValue]);

  // Default primary consultant to the signed-in user on create.
  React.useEffect(() => {
    if (property?.id || !currentUser?.id) return;
    if (holdDraftFieldsRef.current) return;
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

  const userId = currentUser?.id;
  const canAutosave =
    !isEdit &&
    Boolean(userId) &&
    (draftDecision === "none" ||
      draftDecision === "resumed" ||
      draftDecision === "discarded");

  React.useEffect(() => {
    if (isEdit) {
      setPendingDraft(null);
      setDraftDecision("none");
      return;
    }
    if (!userId) return;
    const peek = peekWizardDraft(userId);
    setPendingDraft(peek);
    setDraftDecision(peek ? "pending" : "none");
  }, [isEdit, userId]);

  const persistDraftNow = React.useCallback(async () => {
    if (isEdit || !userId || suppressDraftRef.current) return;
    if (
      draftDecision !== "none" &&
      draftDecision !== "resumed" &&
      draftDecision !== "discarded"
    ) {
      return;
    }
    const values = form.getValues();
    if (!isMeaningfulDraft(values, imageMeta, step)) return;

    setDraftSaveState("saving");
    const result = await saveWizardDraft(userId, step, values, imageMeta);
    if (result.ok) {
      setDraftSaveState("saved");
      if (result.imagesFailed && !imagesWarnedRef.current) {
        imagesWarnedRef.current = true;
        toast.error(
          "فیلدها ذخیره شد؛ ذخیره تصاویر پیش‌نویس ناموفق بود (سهمیه مرورگر)",
        );
      }
      return;
    }
    if (result.reason === "empty") {
      setDraftSaveState("idle");
      return;
    }
    setDraftSaveState("error");
    if (result.reason === "quota" && !quotaWarnedRef.current) {
      quotaWarnedRef.current = true;
      toast.error("فضای مرورگر پر است؛ پیش‌نویس ذخیره نشد");
    }
  }, [draftDecision, form, imageMeta, isEdit, step, userId]);

  const scheduleDraftSave = React.useCallback(() => {
    if (!canAutosave) return;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => {
      void persistDraftNow();
    }, 1000);
  }, [canAutosave, persistDraftNow]);

  React.useEffect(() => {
    if (!canAutosave) return;
    scheduleDraftSave();
  }, [canAutosave, scheduleDraftSave, step, imageMeta]);

  React.useEffect(() => {
    if (!canAutosave) return;
    const sub = form.watch(() => scheduleDraftSave());
    return () => sub.unsubscribe();
  }, [canAutosave, form, scheduleDraftSave]);

  React.useEffect(() => {
    if (!canAutosave) return;
    const flush = () => {
      if (draftTimerRef.current) {
        clearTimeout(draftTimerRef.current);
        draftTimerRef.current = null;
      }
      void persistDraftNow();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, [canAutosave, persistDraftNow]);

  const resumeDraft = async () => {
    if (!userId || restoringDraft) return;
    holdDraftFieldsRef.current = true;
    setRestoringDraft(true);
    try {
      const draft = await loadWizardDraft(userId);
      if (!draft) {
        holdDraftFieldsRef.current = false;
        setPendingDraft(null);
        setDraftDecision("none");
        toast.error("پیش‌نویس پیدا نشد");
        return;
      }
      imageMeta.forEach((img) => revokePreviewUrl(img.url));
      reset(draft.values);
      setImageMeta(draft.images);
      const maxStep =
        draft.values.dealType === DealType.PARTICIPATION ? 4 : 5;
      setStep(Math.min(draft.step, maxStep));
      setPendingDraft(null);
      setDraftDecision("resumed");
      setDraftSaveState("saved");
      toast.success("پیش‌نویس بازیابی شد");
    } catch {
      holdDraftFieldsRef.current = false;
      toast.error("بازیابی پیش‌نویس ناموفق بود");
    } finally {
      setRestoringDraft(false);
    }
  };

  const discardDraft = async () => {
    if (userId) await clearWizardDraft(userId);
    setPendingDraft(null);
    setDraftDecision("discarded");
    setDraftSaveState("idle");
    quotaWarnedRef.current = false;
    imagesWarnedRef.current = false;
  };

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

  const currentValues = watch();
  const completeness = React.useMemo(() => {
    return calculatePropertyCompleteness({
      ...currentValues,
      images: imageMeta.map((i) => i.url),
    });
  }, [currentValues, imageMeta]);

  const handleImagesChange = (next: PropertyImage[]) => {
    const cover = watch("coverImageIndex") ?? 0;
    const coverUrl = imageMeta[cover]?.url;
    let nextCover = 0;
    if (next.length > 0) {
      const found = coverUrl ? next.findIndex((img) => img.url === coverUrl) : -1;
      nextCover = found >= 0 ? found : Math.min(cover, next.length - 1);
    }
    setImageMeta(next);
    setValue(
      "images",
      next.map((i) => i.url),
      { shouldDirty: true, shouldValidate: true },
    );
    if (nextCover !== cover) {
      setValue("coverImageIndex", nextCover, { shouldDirty: true });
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
    const propertyType = watch("propertyType");
    const missing: string[] = [];
    for (const field of fields) {
      const { error } = getFieldState(field, form.formState);
      if (error) {
        const label = resolveFieldLabel(field, propertyType);
        if (!missing.includes(label)) {
          missing.push(label);
        }
      }
    }
    return missing;
  };

  const validateStep = async (): Promise<{
    ok: boolean;
    missing: string[];
    duplicateCode?: boolean;
  }> => {
    const propertyType = watch("propertyType");
    let fields = (stepFields[step] ?? []) as Path<PropertyFormValues>[];
    if (!isParticipation && step === 1) {
      fields = standardStep1Fields(propertyType) as Path<PropertyFormValues>[];
    } else if (!isParticipation && step === 3) {
      fields = standardStep3Fields(propertyType) as Path<PropertyFormValues>[];
    } else if (!isParticipation && step === 4) {
      fields = standardStep4Fields(propertyType) as Path<PropertyFormValues>[];
    }

    if (step === 0) {
      const stepFieldsList = standardStep0Fields(
        isParticipation,
        propertyType,
        dealType,
      ) as Path<PropertyFormValues>[];
      const ok = await trigger(stepFieldsList);
      const missing = ok ? [] : collectMissing(stepFieldsList);
      if (!ok && missing.length === 0) {
        missing.push(
          ...labelsFromErrors(form.formState.errors, propertyType, stepFieldsList),
        );
      }
      if (!ok && missing.length === 0) {
        missing.push("فیلدهای الزامی این مرحله");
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
              if (isEdit) {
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
                if (!missing.includes(FIELD_LABELS.code!)) {
                  missing.push(FIELD_LABELS.code!);
                }
                return { ok: false, missing, duplicateCode: true };
              }
              toast.message(
                <span className="leading-relaxed">
                  کد ملک به{" "}
                  <span className="font-semibold text-amber-300">
                    {suggestion}
                  </span>{" "}
                  به‌روز شد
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
              if (!missing.includes(FIELD_LABELS.code!)) {
                missing.push(FIELD_LABELS.code!);
              }
              return { ok: false, missing, duplicateCode: true };
            }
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

      if (!ok || missing.length > 0) {
        return { ok: false, missing };
      }
      return { ok: true, missing: [] };
    }

    // Keep form images in sync before validating the gallery step.
    if (
      (!isParticipation && step === 5) ||
      (isParticipation && step === 4)
    ) {
      setValue(
        "images",
        imageMeta.map((i) => i.url),
        { shouldValidate: false },
      );
    }

    const ok = await trigger(fields);
    const missing = ok ? [] : collectMissing(fields);
    if (!ok && missing.length === 0) {
      missing.push(
        ...labelsFromErrors(form.formState.errors, watch("propertyType"), fields),
      );
    }
    if (!ok && missing.length === 0) {
      missing.push("فیلدهای الزامی این مرحله");
    }
    return { ok: ok && missing.length === 0, missing };
  };

  const goNext = async () => {
    // Click and an implicit form submit can both reach here in one gesture.
    if (advancingRef.current) return;
    advancingRef.current = true;
    try {
      const { ok, missing, duplicateCode } = await validateStep();
      if (!ok) {
        if (!duplicateCode) {
          toastRequiredFields(missing);
        }
        return;
      }
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setStep((s) => Math.min(s + 1, stepLabels.length - 1));
    } finally {
      advancingRef.current = false;
    }
  };

  const goPrev = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setStep((s) => Math.max(s - 1, 0));
  };

  const onSubmit = async (values: PropertyFormValues) => {
    // Edit mode is already complete, so a submit before the last step would
    // save and leave. Owner/gallery (or participation finalize) must stay reachable.
    if (step < stepLabels.length - 1) return;

    // Prefer freshly picked gallery files over stale form URLs.
    const syncedImages = imageMeta.map((i) => i.url).filter(Boolean);
    values.images = syncedImages;

    const payload = formValuesToCreateInput(values);
    if (!payload.consultantId && currentUser?.id) {
      payload.consultantId = currentUser.id;
    }
    payload.isConfidential = false;
    if (payload.fileOwnership === FileOwnership.AGENCY) {
      const team = new Set(payload.followerIds ?? []);
      if (payload.consultantId) team.add(payload.consultantId);
      payload.followerIds = [...team];
    } else {
      payload.followerIds = [];
    }

    try {
      // Upload newly picked files to API, keep already-remote URLs.
      const newFiles = imageMeta
        .map((i) => i.file)
        .filter((f): f is File => Boolean(f));

      let uploadedUrls: string[] = [];
      let allocatedPropertyId = isEdit ? property?.id : undefined;
      if (newFiles.length > 0) {
        toast.message(`در حال آپلود ${newFiles.length} تصویر...`);
        const uploaded = await uploadPropertyImages(newFiles, allocatedPropertyId);
        uploadedUrls = uploaded.urls;
        allocatedPropertyId = uploaded.propertyId || allocatedPropertyId;
      }
      const coverIndex = Number(
        getValues("coverImageIndex") ?? values.coverImageIndex ?? 0,
      );
      const gallery = finalizeGalleryUrls(imageMeta, uploadedUrls, coverIndex);
      payload.images = gallery.urls;
      payload.coverImageIndex = gallery.coverImageIndex;

      const saved =
        isEdit && property?.id
          ? await updateProperty(property.id, payload)
          : await createProperty({
              ...payload,
              ...(allocatedPropertyId ? { id: allocatedPropertyId } : {}),
            });

      toast.success(
        isEdit ? "ملک با موفقیت به‌روزرسانی شد" : "ملک با موفقیت ایجاد شد",
      );
      if (!isEdit && userId) {
        suppressDraftRef.current = true;
        if (draftTimerRef.current) {
          clearTimeout(draftTimerRef.current);
          draftTimerRef.current = null;
        }
        await clearWizardDraft(userId);
        setDraftSaveState("idle");
        setPendingDraft(null);
      }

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
      toast.error(mapPropertySaveError(err));
    }
  };

  const busy = isSubmitting || archiving || checkingCode || restoringDraft;
  const isLast = step === stepLabels.length - 1;

  return (
    <div ref={wizardTopRef} className={cn("space-y-6", className)}>
      {draftDecision === "pending" && pendingDraft ? (
        <div className="flex flex-col gap-3 rounded-xl border border-violet-500/30 bg-violet-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium">پیش‌نویس ذخیره‌شده پیدا شد</p>
            <p className="text-xs text-muted-foreground">
              آخرین ذخیره: {formatJalaliDateTime(pendingDraft.savedAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void discardDraft()}
              disabled={busy}
            >
              حذف
            </Button>
            <Button
              type="button"
              onClick={() => void resumeDraft()}
              disabled={busy}
            >
              ادامه
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">کیفیت و درصد تکمیل فایل:</span>
          <span className="font-heading font-bold text-foreground">
            {toPersianDigits(completeness.score)}٪
          </span>
          <span
            className={cn(
              "rounded-md border px-1.5 py-0.5 text-[10px] font-medium",
              completeness.badgeClass,
            )}
          >
            {completeness.tierLabel}
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted/60">
            <div
              className={cn(
                "h-full transition-all duration-300 rounded-full",
                completeness.bgClass,
              )}
              style={{ width: `${completeness.score}%` }}
            />
          </div>
          <span className="text-[10px] text-muted-foreground">
            {completeness.score >= 80
              ? "کیفیت عالی"
              : "پر کردن فیلدهای اختیاری کیفیت فایل را ارتقا می‌دهد"}
          </span>
        </div>
      </div>

      <WizardStepper
        steps={stepLabels}
        current={step}
        onStepSelect={isEdit ? setStep : undefined}
      />

      <form
        onSubmit={(event) => {
          // Standard wizard: steps 0–4 advance. Participation: steps 0–3 advance.
          // Save only when the visible stepper is on its last step.
          if (step < stepLabels.length - 1) {
            event.preventDefault();
            void goNext();
            return;
          }
          void handleSubmit(onSubmit, (formErrors) => {
            const missing = labelsFromErrors(
              formErrors,
              getValues("propertyType"),
            );
            if (missing.length === 0) {
              missing.push("فیلدهای الزامی این فرم");
            }
            toastRequiredFields(missing);
            // Jump toward first failing standard step when possible
            if (!isParticipation) {
              const pt = getValues("propertyType");
              if (
                formErrors.dealType ||
                formErrors.title ||
                formErrors.code ||
                formErrors.propertyType ||
                formErrors.area ||
                formErrors.usageType ||
                formErrors.additionalUsageTypes ||
                formErrors.usageSections ||
                formErrors.rooms ||
                formErrors.masterRooms ||
                formErrors.landArea ||
                formErrors.landWidth ||
                formErrors.landDepth ||
                formErrors.passageWidth ||
                formErrors.buildingDensity ||
                formErrors.occupancyRatio ||
                formErrors.landPlacement ||
                formErrors.landUseType ||
                formErrors.hasMunicipalCorrection ||
                formErrors.municipalCorrectionArea ||
                formErrors.shopFrontage ||
                formErrors.shopFloor ||
                formErrors.shopPlacement ||
                formErrors.rentContractType ||
                formErrors.projectName ||
                formErrors.developerName ||
                formErrors.projectPhase ||
                formErrors.unitUnassigned ||
                formErrors.expectedDeliveryJalali ||
                formErrors.expectedDeliverySeason ||
                formErrors.constructionProgress ||
                formErrors.progressPercent ||
                (formErrors.buildingAge && (isHouseOrVilla(pt) || isIndustrial(pt)))
              )
                setStep(0);
              else if (
                formErrors.province ||
                formErrors.city ||
                formErrors.district ||
                formErrors.street ||
                formErrors.alley ||
                formErrors.plaque ||
                formErrors.unitNumber ||
                formErrors.buildingFloors ||
                formErrors.unitsPerFloor ||
                formErrors.floor ||
                formErrors.buildingAge ||
                formErrors.fullAddress ||
                formErrors.coordinates
              )
                setStep(1);
              else if (
                formErrors.pricePerMeter ||
                formErrors.price ||
                formErrors.priceNegotiable ||
                formErrors.mortgage ||
                formErrors.rent ||
                formErrors.rentConvertible ||
                formErrors.conversionRate ||
                formErrors.monthlyCharge ||
                formErrors.rentPaymentDue ||
                formErrors.paymentCash ||
                formErrors.paymentInstallment ||
                formErrors.paymentBarter ||
                formErrors.priceNotes ||
                formErrors.downPayment ||
                formErrors.installmentCount ||
                formErrors.installmentAmount ||
                formErrors.deliveryPayment
              )
                setStep(2);
              else if (
                formErrors.architectureStyle ||
                formErrors.parkingType ||
                formErrors.parking ||
                formErrors.elevator ||
                formErrors.elevatorType ||
                formErrors.warehouse ||
                formErrors.facadeMaterial ||
                formErrors.flooringType ||
                formErrors.cabinetType ||
                formErrors.guardName ||
                formErrors.guardPhone ||
                formErrors.propertyCondition ||
                formErrors.unitPosition ||
                formErrors.villaStructureType ||
                formErrors.villaPosition ||
                formErrors.landSuitabilities ||
                formErrors.constructionPermit ||
                formErrors.existingBuildingArea ||
                formErrors.allowedFloors ||
                formErrors.hasThreePhasePower ||
                formErrors.industrialStructureType ||
                formErrors.ceilingHeight ||
                formErrors.powerAmperage ||
                formErrors.commercialGroundFloor ||
                formErrors.requiredParkingCount ||
                formErrors.shopTenure ||
                formErrors.shopOccupancy ||
                formErrors.vacancyStatus ||
                formErrors.leaseDuration ||
                formErrors.furnishing ||
                formErrors.commercialRentSubject ||
                formErrors.petsAllowed ||
                formErrors.utilitiesPayer ||
                formErrors.hasDilapidatedBuilding ||
                formErrors.exchangeable ||
                formErrors.preSaleContractStatus ||
                formErrors.hasBuildingPermit ||
                (formErrors.deedStatuses && isShop(pt))
              )
                setStep(3);
              else if (
                formErrors.deliveryStatus ||
                formErrors.amenities ||
                (formErrors.deedStatuses && !isShop(pt))
              )
                setStep(4);
              else
                setStep(5);
            } else {
              const pErrors = formErrors.participation;
              if (formErrors.dealType || formErrors.title || formErrors.code) {
                setStep(0);
              } else if (
                formErrors.city ||
                formErrors.district ||
                pErrors?.fileRange ||
                pErrors?.neighborhood ||
                pErrors?.street ||
                pErrors?.alley ||
                pErrors?.plaque ||
                pErrors?.landArea ||
                pErrors?.landFrontage ||
                pErrors?.landPosition ||
                pErrors?.currentUsage ||
                pErrors?.ownershipModel
              ) {
                setStep(1);
              } else if (pErrors?.owners) {
                setStep(2);
              } else if (
                pErrors?.permitStatus ||
                pErrors?.allowedFloors ||
                pErrors?.allowedDensity ||
                pErrors?.occupancyRatio ||
                pErrors?.buildableUnits ||
                pErrors?.approxUsefulArea ||
                pErrors?.ownersSharePercent ||
                pErrors?.builderSharePercent ||
                pErrors?.totalBlaavaz ||
                pErrors?.valuationAddendum ||
                pErrors?.buildProposalTime ||
                pErrors?.expectedMaterialCost ||
                pErrors?.proposedContractType
              ) {
                setStep(3);
              } else if (
                formErrors.fileOwnership ||
                pErrors?.consultantNotes ||
                pErrors?.documents ||
                formErrors.status ||
                pErrors?.giftSuite ||
                formErrors.images
              ) {
                setStep(4);
              }
            }
          })(event);
        }}
        className="rounded-xl border border-border/60 bg-card p-4 sm:p-6"
        noValidate
      >
        <input
          type="hidden"
          {...register("coverImageIndex", { valueAsNumber: true })}
        />
        {step === 0 ? (
          <BasicInfoStep form={form} codeReadOnly isEdit={isEdit} />
        ) : null}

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
            <ParticipationFinalizeStep
              form={form}
              consultants={consultants}
              currentUserId={currentUser?.id}
              canFullManage={!isEdit || property?.canFullManage !== false}
            />
            <div className="space-y-2">
              <p className="text-sm font-medium">
                تصاویر / مدارک تصویری{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (اختیاری)
                </span>
              </p>
              <PropertyImageUpload
                images={imageMeta}
                onChange={handleImagesChange}
                disabled={busy}
                coverIndex={watch("coverImageIndex") ?? 0}
                onCoverIndexChange={(index) =>
                  setValue("coverImageIndex", index, {
                    shouldDirty: true,
                    shouldTouch: true,
                    shouldValidate: true,
                  })
                }
              />
            </div>
          </div>
        ) : null}

        <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-col gap-2 border-t border-border/60 bg-card/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:static sm:mx-0 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:bg-transparent sm:px-0 sm:py-0 sm:pt-4 sm:backdrop-blur-none">
          {!isEdit && draftSaveState !== "idle" ? (
            <span className="text-center text-xs text-muted-foreground sm:hidden">
              {draftSaveState === "saving"
                ? "در حال ذخیره…"
                : draftSaveState === "saved"
                  ? "ذخیره شد"
                  : "ذخیره پیش‌نویس ناموفق"}
            </span>
          ) : null}

          <div className="flex w-full items-center justify-between gap-2.5 sm:w-auto sm:flex-1">
            <Button
              type="button"
              variant="outline"
              onClick={goPrev}
              disabled={step === 0 || busy}
              className="flex-1 sm:flex-initial"
            >
              <ArrowRightIcon />
              قبلی
            </Button>

            <div className="flex flex-1 items-center justify-end gap-3 sm:flex-initial">
              {!isEdit && draftSaveState !== "idle" ? (
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {draftSaveState === "saving"
                    ? "در حال ذخیره…"
                    : draftSaveState === "saved"
                      ? "ذخیره شد"
                      : "ذخیره پیش‌نویس ناموفق"}
                </span>
              ) : null}
              {!isLast ? (
                <Button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    void goNext();
                  }}
                  disabled={busy}
                  className="w-full sm:w-auto"
                >
                  {checkingCode ? <Loader2Icon className="animate-spin" /> : null}
                  بعدی
                  <ArrowLeftIcon />
                </Button>
              ) : (
                <Button type="submit" disabled={busy} className="w-full sm:w-auto">
                  {busy ? <Loader2Icon className="animate-spin" /> : null}
                  {isEdit ? "ذخیره تغییرات" : "ثبت ملک"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
