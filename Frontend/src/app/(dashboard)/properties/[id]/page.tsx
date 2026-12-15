"use client";

/**
 * AMLAK CRM — Property Detail Page
 * Compact listing profile: hero gallery + summary rail, then notes/map.
 */

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRightIcon,
  Building2Icon,
  CarIcon,
  GlobeIcon,
  HandshakeIcon,
  ImagesIcon,
  LayersIcon,
  MapPinIcon,
  MegaphoneIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PhoneIcon,
  PrinterIcon,
  Trash2Icon,
  WarehouseIcon,
  ZapIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  PropertyCompletenessBadge,
  PropertyCompletenessWidget,
} from "@/modules/properties/property-completeness-badge";

import {
  ARCHITECTURE_STYLE_LABELS,
  BUILDING_AGE_LABELS,
  CABINET_TYPE_LABELS,
  CONSTRUCTION_PERMIT_LABELS,
  CONSTRUCTION_STAGE_LABELS,
  DEAL_TYPE_LABELS,
  DEED_STATUS_LABELS,
  DELIVERY_SEASON_LABELS,
  DELIVERY_STATUS_LABELS,
  ELEVATOR_TYPE_LABELS,
  FACADE_MATERIAL_LABELS,
  FLOORING_TYPE_LABELS,
  FURNISHING_LABELS,
  INDUSTRIAL_STRUCTURE_TYPE_LABELS,
  LAND_PLACEMENT_LABELS,
  LAND_SUITABILITY_LABELS,
  LAND_USE_TYPE_LABELS,
  LEASE_DURATION_LABELS,
  PARKING_TYPE_LABELS,
  PETS_ALLOWED_LABELS,
  PRE_SALE_CONTRACT_STATUS_LABELS,
  PROPERTY_CONDITION_LABELS,
  PROPERTY_STATUS_COLORS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  RENT_CONTRACT_TYPE_LABELS,
  RENT_PAYMENT_DUE_LABELS,
  COMMERCIAL_RENT_SUBJECT_LABELS,
  SHOP_FLOOR_LABELS,
  SHOP_OCCUPANCY_LABELS,
  SHOP_PLACEMENT_LABELS,
  SHOP_TENURE_LABELS,
  UNIT_POSITION_LABELS,
  PROPERTY_ORIENTATION_LABELS,
  normalizeLegacyCornerPlacement,
  USER_ROLE_LABELS,
  UTILITIES_PAYER_LABELS,
  VACANCY_STATUS_LABELS,
  VILLA_POSITION_LABELS,
  VILLA_STRUCTURE_TYPE_LABELS,
  commercialRentInvolvesGoodwill,
  deedStatusesDisplayLabel,
  isHouseOrVilla,
  isIndustrial,
  isLand,
  isPreSaleListing,
  isShop,
  isWholeBuilding,
  villaShowsElevator,
} from "@/constants";
import { toPersianDigits } from "@/lib/jalali";
import { formatRoomsBreakdown } from "@/lib/property-rooms";
import { formatUsageLabel, formatUsageSectionDetail } from "@/lib/property-usage";
import { cn } from "@/lib/utils";
import {
  BuildingAge,
  PermissionAction,
  PermissionModule,
  UserRole,
  type ArchitectureStyle,
  type CabinetType,
  type Customer,
  type DeedStatus,
  type ConstructionPermitType,
  type ConstructionStage,
  type DeliverySeason,
  type DeliveryStatus,
  type FacadeMaterial,
  type LandPlacement,
  type LandSuitability,
  type LandUseType,
  type FlooringType,
  type Furnishing,
  type IndustrialStructureType,
  type LeaseDuration,
  type ListingMode,
  type ParkingType,
  type PetsAllowed,
  type PreSaleContractStatus,
  type Property,
  type PropertyCondition,
  type PropertyOrientation,
  type RentContractType,
  type RentPaymentDue,
  type CommercialRentSubject,
  type ShopFloor,
  type ShopOccupancy,
  type ShopPlacement,
  type ShopTenure,
  type UnitPosition,
  type User,
  type UtilitiesPayer,
  type VacancyStatus,
  type VillaPosition,
  type VillaStructureType,
  DealType,
} from "@/types";
import * as propertyService from "@/services/property-service";
import * as customerService from "@/services/customer-service";
import { usePropertyStore } from "@/store/property-store";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import {
  EmptyState,
  ListSkeleton,
  PageHeader,
  StatusBadge,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatCurrency, formatDate, getInitials } from "@/utils/format";
import { resolveStaffUser } from "@/lib/resolve-staff-user";
import { PropertyGallery } from "@/modules/properties/property-gallery";
import { PropertyCard } from "@/modules/properties/property-card";
import { DivarAdDialog } from "@/modules/properties/divar-ad-dialog";
import {
  buildCreateDealHref,
  canOperateDealOnProperty,
  isPropertyOpenForDeal,
} from "@/modules/deals/deal-entry";

export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();

  const deleteProperty = usePropertyStore((s) => s.deleteProperty);

  const assignees = useUserStore((s) => s.assignees);
  const fetchAssignees = useUserStore((s) => s.fetchAssignees);
  const getUserById = useUserStore((s) => s.getUserById);
  const currentUser = useUserStore((s) => s.currentUser);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);

  const canUpdate = hasPermission(PermissionModule.PROPERTIES, PermissionAction.UPDATE);
  const canDelete = hasPermission(PermissionModule.PROPERTIES, PermissionAction.DELETE);
  const canDownload = hasPermission(PermissionModule.PROPERTIES, PermissionAction.DOWNLOAD);
  const canPrint = hasPermission(PermissionModule.PROPERTIES, PermissionAction.PRINT);
  const canCreateDeal = hasPermission(PermissionModule.DEALS, PermissionAction.CREATE);

  const [property, setProperty] = React.useState<Property | null>(null);
  const [owner, setOwner] = React.useState<Customer | null>(null);
  const [related, setRelated] = React.useState<Property[]>([]);
  const [resolvedConsultant, setResolvedConsultant] = React.useState<User | null>(
    null,
  );
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [divarOpen, setDivarOpen] = React.useState(false);
  const [downloadingImages, setDownloadingImages] = React.useState(false);

  const loadProperty = React.useCallback(async () => {
    setLoading(true);
    try {
      const result = await propertyService.getPropertyById(id);
      if (!result) {
        setNotFound(true);
      } else {
        setProperty(result);
        setNotFound(false);

        // Resolve owner.
        if (result.ownerId) {
          const o = await customerService.getCustomerById(result.ownerId);
          setOwner(o);
        } else {
          setOwner(null);
        }

        // Related: same type/city excluding current.
        const { data } = await propertyService.getProperties({
          page: 1,
          limit: 50,
          sortBy: "createdAt",
          sortOrder: "desc",
        });
        setRelated(
          data
            .filter(
              (p) =>
                p.id !== result.id &&
                (p.propertyType === result.propertyType ||
                  p.city === result.city),
            )
            .slice(0, 4),
        );
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  React.useEffect(() => {
    void fetchAssignees();
    void fetchPermissions();
    void loadProperty();
  }, [fetchAssignees, fetchPermissions, loadProperty]);

  // Ensure that opening a property detail view always starts at the top,
  // both immediately on navigation and after asynchronous data finish loading.
  React.useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const mainEl = document.querySelector("main");
    if (mainEl) {
      mainEl.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [id, loading]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  const [isPublished, setIsPublished] = React.useState(property?.publishToSite !== false);
  const [togglingPublish, setTogglingPublish] = React.useState(false);

  React.useEffect(() => {
    if (property) setIsPublished(property.publishToSite !== false);
  }, [property?.publishToSite]);

  const handleTogglePublish = async () => {
    if (!property || togglingPublish) return;
    setTogglingPublish(true);
    const next = !isPublished;
    setIsPublished(next);
    try {
      await propertyService.togglePropertyPublishToSite(property.id, next);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("landing:refresh"));
      }
      toast.success(next ? "ملک در وب‌سایت عمومی منتشر شد" : "ملک از وب‌سایت عمومی برداشته شد");
    } catch {
      setIsPublished(!next);
      toast.error("خطا در تغییر وضعیت انتشار در وب‌سایت");
    } finally {
      setTogglingPublish(false);
    }
  };

  const consultant = React.useMemo<User | undefined>(() => {
    const fromList = resolveStaffUser(
      assignees,
      property?.consultantId,
      currentUser,
    );
    if (fromList) return fromList;
    if (
      resolvedConsultant &&
      resolvedConsultant.id === property?.consultantId
    ) {
      return resolvedConsultant;
    }
    return undefined;
  }, [assignees, property?.consultantId, currentUser, resolvedConsultant]);

  React.useEffect(() => {
    const consultantId = property?.consultantId?.trim();
    if (!consultantId) {
      setResolvedConsultant(null);
      return;
    }
    if (resolveStaffUser(assignees, consultantId, currentUser)) {
      setResolvedConsultant(null);
      return;
    }
    let cancelled = false;
    void getUserById(consultantId).then((user) => {
      if (!cancelled) setResolvedConsultant(user);
    });
    return () => {
      cancelled = true;
    };
  }, [property?.consultantId, assignees, currentUser, getUserById]);

  const handleDownloadImages = async () => {
    if (!property) return;
    setDownloadingImages(true);
    try {
      await propertyService.downloadPropertyImagesZip(property.id, property.code);
      toast.success("عکس‌های فایل دانلود شد");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "دانلود عکس‌ها ناموفق بود",
      );
    } finally {
      setDownloadingImages(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteProperty(id);
      toast.success("به سطل زباله منتقل شد");
      router.push("/properties");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "حذف ملک ناموفق بود",
      );
    }
  };

  if (loading) {
    return (
      <div className="min-w-0 space-y-4 sm:space-y-6">
        <PageHeader title="ملک" description="در حال بارگذاری…" />
        <ListSkeleton items={4} />
      </div>
    );
  }

  if (notFound || !property) {
    return (
      <div className="min-w-0 space-y-4 sm:space-y-6">
        <PageHeader title="ملک یافت نشد" />
        <EmptyState
          icon={Building2Icon}
          title="ملک یافت نشد"
          description="ممکن است این ملک حذف شده باشد."
          action={
            <Button nativeButton={false} render={<Link href="/properties" />}>
              <ArrowRightIcon className="rtl:rotate-180" />
              بازگشت به املاک
            </Button>
          }
        />
      </div>
    );
  }

  const hasRental =
    property.dealType === DealType.RENT ||
    property.mortgage > 0 ||
    property.rent > 0;
  const goodwillPricing = commercialRentInvolvesGoodwill(
    property.commercialRentSubject,
  );
  const locationLine = [property.city, property.district].filter(Boolean).join("، ");
  const extraDetails = collectExtraDetails(property);
  const hasNotes = Boolean(property.publicNotes || property.description || property.privateNotes);
  const hasAmenities = (property.amenities?.length ?? 0) > 0;
  const hasStory = hasNotes || hasAmenities || extraDetails.length > 0;
  const canDeal =
    canCreateDeal &&
    isPropertyOpenForDeal(property.status) &&
    canOperateDealOnProperty(
      property.consultantId,
      currentUser?.id,
      currentUser?.role,
    );
  const canImages =
    canDownload &&
    property.canFullManage &&
    (property.images?.length ?? 0) > 0;
  const hasMoreActions =
    canDeal ||
    property.canFullManage ||
    canImages ||
    (canDelete && property.canFullManage);

  return (
    <div className="min-w-0 space-y-8">
      <motion.header
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="min-w-0"
      >
        <nav aria-label="مسیر راهنما" className="mb-3">
          <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            <li>
              <Link href="/dashboard" className="transition-colors hover:text-foreground">
                خانه
              </Link>
            </li>
            <li className="opacity-40">/</li>
            <li>
              <Link href="/properties" className="transition-colors hover:text-foreground">
                املاک
              </Link>
            </li>
            <li className="opacity-40">/</li>
            <li className="font-medium text-foreground">{property.code}</li>
          </ol>
        </nav>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
                {property.title}
              </h1>
              <StatusBadge
                status={property.status}
                label={PROPERTY_STATUS_LABELS[property.status]}
                colorClassName={PROPERTY_STATUS_COLORS[property.status]}
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span>{PROPERTY_TYPE_LABELS[property.propertyType]}</span>
              {formatUsageLabel(property) ? (
                <span>{formatUsageLabel(property)}</span>
              ) : null}
              {property.dealType ? (
                <span>{DEAL_TYPE_LABELS[property.dealType]}</span>
              ) : null}
              {isPreSaleListing(
                property.propertyType,
                property.dealType,
                property.listingMode as ListingMode | undefined,
              ) ? (
                <Badge variant="secondary">پیش‌فروش</Badge>
              ) : null}
              {locationLine ? (
                <span className="inline-flex items-center gap-1">
                  <MapPinIcon className="size-3.5" />
                  {locationLine}
                </span>
              ) : null}
              {property.fileOwnership === "AGENCY" &&
              (property.followerIds?.length ?? 0) > 0 ? (
                <Badge variant="outline">تیمی</Badge>
              ) : null}
              <button
                type="button"
                onClick={handleTogglePublish}
                disabled={togglingPublish || !canUpdate}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all cursor-pointer md:min-h-0 md:px-2.5 md:py-0.5",
                  isPublished
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 shadow-xs"
                    : "bg-muted text-muted-foreground border border-border line-through opacity-70",
                )}
                title={isPublished ? "کلیک برای عدم انتشار در وب‌سایت" : "کلیک برای انتشار در وب‌سایت"}
              >
                <GlobeIcon className="size-3.5" />
                <span>{isPublished ? "منتشر شده در وب‌سایت" : "عدم انتشار در وب‌سایت"}</span>
              </button>
              <PropertyCompletenessBadge property={property} />
            </div>
          </div>

          <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
            {canUpdate && property.canManage ? (
              <Button
                className="flex-1 sm:flex-initial"
                nativeButton={false}
                render={<Link href={`/properties/${property.id}/edit`} />}
              >
                <PencilIcon />
                ویرایش
              </Button>
            ) : null}
            {hasMoreActions ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="outline" size="icon" aria-label="عملیات بیشتر">
                      <MoreHorizontalIcon />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end" className="w-[min(14rem,calc(100vw-1.5rem))]">
                  {canDeal ? (
                    <DropdownMenuItem
                      render={
                        <Link
                          href={buildCreateDealHref({
                            propertyId: property.id,
                            type: property.dealType || undefined,
                          })}
                        />
                      }
                    >
                      <HandshakeIcon />
                      ایجاد معامله
                    </DropdownMenuItem>
                  ) : null}
                  {canUpdate && property.canManage ? (
                    <DropdownMenuItem
                      disabled={togglingPublish}
                      onClick={() => void handleTogglePublish()}
                    >
                      <GlobeIcon />
                      {isPublished ? "برداشتن از وب‌سایت عمومی" : "انتشار در وب‌سایت عمومی"}
                    </DropdownMenuItem>
                  ) : null}
                  {property.canFullManage ? (
                    <DropdownMenuItem onClick={() => setDivarOpen(true)}>
                      <MegaphoneIcon />
                      کپی آگهی دیوار
                    </DropdownMenuItem>
                  ) : null}
                  {canImages ? (
                    <DropdownMenuItem
                      disabled={downloadingImages}
                      onClick={() => void handleDownloadImages()}
                    >
                      <ImagesIcon />
                      دانلود عکس‌ها
                    </DropdownMenuItem>
                  ) : null}
                  {canPrint && property.canFullManage ? (
                    <DropdownMenuItem
                      render={<Link href={`/properties/${property.id}/sheet`} />}
                    >
                      <PrinterIcon />
                      برگه PDF
                    </DropdownMenuItem>
                  ) : null}
                  {canDelete && property.canFullManage ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setDeleteOpen(true)}
                      >
                        <Trash2Icon />
                        حذف
                      </DropdownMenuItem>
                    </>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>
      </motion.header>

      {currentUser?.role === UserRole.SUPER_ADMIN &&
      property.originalConsultantName ? (
        <div className="rounded-xl bg-amber-500/10 px-4 py-3 text-sm ring-1 ring-amber-500/30">
          <p className="font-medium text-amber-900 dark:text-amber-100">
            سند انتقال مالکیت (فقط مدیر ارشد)
          </p>
          <p className="mt-1 text-muted-foreground">
            ثبت‌کننده قبلی:{" "}
            <span className="font-medium text-foreground">
              {property.originalConsultantName}
            </span>
            {property.ownershipTransferredAt
              ? ` — انتقال در ${formatDate(property.ownershipTransferredAt)}`
              : ""}
            . پس از بازیابی، این فایل به نام مدیر ارشد ثبت شده است.
          </p>
        </div>
      ) : null}

      <div className="grid items-stretch gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7 xl:col-span-8">
          <PropertyGallery
            fillHeight
            images={property.images}
            coverIndex={property.coverImageIndex}
            title={property.title}
            propertyType={property.propertyType}
          />
        </div>

        <aside className="min-w-0 lg:col-span-5 xl:col-span-4 space-y-4">
          <PropertyCompletenessWidget
            property={property}
            editHref={`/properties/${property.id}/edit`}
          />
          <div className="flex flex-col gap-5 rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                {hasRental
                  ? property.mortgage > 0 && property.rent <= 0
                    ? "رهن کامل"
                    : property.mortgage > 0 && property.rent > 0
                      ? "رهن و اجاره"
                      : "اجاره ماهانه"
                  : "قیمت کل"}
              </p>
              <p className="font-heading text-3xl font-semibold tracking-tight break-words">
                {hasRental
                  ? property.mortgage > 0 && property.rent <= 0
                    ? formatCurrency(property.mortgage)
                    : property.rent > 0
                      ? formatCurrency(property.rent)
                      : formatCurrency(property.mortgage)
                  : formatCurrency(property.price)}
              </p>
              {hasRental ? (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {(property.mortgage ?? 0) > 0 ? (
                    <div className="rounded-xl bg-muted/40 px-3 py-2">
                      <p className="text-[11px] text-muted-foreground">
                        {goodwillPricing ? "رهن سرقفلی" : "رهن / ودیعه"}
                      </p>
                      <p className="text-sm font-medium break-words">
                        {formatCurrency(property.mortgage)}
                      </p>
                    </div>
                  ) : null}
                  {(property.rent ?? 0) > 0 ? (
                    <div className="rounded-xl bg-muted/40 px-3 py-2">
                      <p className="text-[11px] text-muted-foreground">
                        {goodwillPricing ? "اجاره سرقفلی" : "اجاره ماهانه"}
                      </p>
                      <p className="text-sm font-medium break-words">
                        {formatCurrency(property.rent)}
                      </p>
                    </div>
                  ) : null}
                  {(property.monthlyCharge ?? 0) > 0 ? (
                    <div className="rounded-xl bg-muted/40 px-3 py-2">
                      <p className="text-[11px] text-muted-foreground">شارژ ماهانه</p>
                      <p className="text-sm font-medium break-words">
                        {formatCurrency(property.monthlyCharge ?? 0)}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(property.price, false)}
                </p>
              )}
              {!hasRental && property.pricePerMeter ? (
                <p className="text-xs text-muted-foreground">
                  هر متر {formatCurrency(property.pricePerMeter)}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-1.5">
                {property.priceNegotiable ? (
                  <Badge variant="secondary">قابل مذاکره</Badge>
                ) : null}
                {property.paymentCash ? <Badge variant="outline">نقد</Badge> : null}
                {property.paymentInstallment ? (
                  <Badge variant="outline">اقساط</Badge>
                ) : null}
                {property.paymentBarter ? (
                  <Badge variant="outline">تهاتر</Badge>
                ) : null}
              </div>
              {property.priceNotes ? (
                <p className="text-sm leading-6 text-muted-foreground">
                  {property.priceNotes}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <StatTile
                label={
                  isShop(property.propertyType)
                    ? "متراژ مفید"
                    : isLand(property.propertyType)
                      ? "متراژ کل"
                      : isHouseOrVilla(property.propertyType)
                        ? "متراژ بنا"
                        : "متراژ"
                }
                value={`${toPersianDigits(property.area)} متر`}
              />
              {isShop(property.propertyType) ? (
                <StatTile
                  label="عرض دهنه"
                  value={
                    (property.shopFrontage ?? 0) > 0
                      ? `${toPersianDigits(property.shopFrontage ?? 0)} متر`
                      : "—"
                  }
                />
              ) : isLand(property.propertyType) ? (
                <StatTile
                  label="عرض ملک"
                  value={
                    (property.landWidth ?? 0) > 0
                      ? `${toPersianDigits(property.landWidth ?? 0)} متر`
                      : "—"
                  }
                />
              ) : (isHouseOrVilla(property.propertyType) ||
                  isWholeBuilding(property.propertyType) ||
                  isIndustrial(property.propertyType)) &&
                (property.landArea ?? 0) > 0 ? (
                <StatTile
                  label="متراژ زمین"
                  value={`${toPersianDigits(property.landArea ?? 0)} متر`}
                />
              ) : isIndustrial(property.propertyType) ? (
                <StatTile
                  label="نوع سازه"
                  value={
                    labeledEnum(
                      property.industrialStructureType as IndustrialStructureType,
                      INDUSTRIAL_STRUCTURE_TYPE_LABELS,
                    ) ?? "—"
                  }
                />
              ) : (
                <StatTile
                  label="اتاق"
                  value={formatRoomsBreakdown(property.rooms, property.masterRooms)}
                />
              )}
              {isShop(property.propertyType) ? (
                <StatTile
                  label="طبقه"
                  value={
                    labeledEnum(property.shopFloor as ShopFloor, SHOP_FLOOR_LABELS) ?? "—"
                  }
                />
              ) : isLand(property.propertyType) ? (
                <StatTile
                  label="تراکم"
                  value={
                    (property.buildingDensity ?? 0) > 0
                      ? `${toPersianDigits(property.buildingDensity ?? 0)}٪`
                      : "—"
                  }
                />
              ) : isHouseOrVilla(property.propertyType) ? (
                <StatTile
                  label="اتاق"
                  value={formatRoomsBreakdown(property.rooms, property.masterRooms)}
                />
              ) : isIndustrial(property.propertyType) ? (
                (property.ceilingHeight ?? 0) > 0 ? (
                  <StatTile
                    label="ارتفاع سقف"
                    value={`${toPersianDigits(property.ceilingHeight ?? 0)} متر`}
                  />
                ) : (
                  <StatTile
                    label="برق سه‌فاز"
                    value={
                      property.hasThreePhasePower
                        ? (property.powerAmperage ?? 0) > 0
                          ? `${toPersianDigits(property.powerAmperage ?? 0)} آمپر`
                          : "دارد"
                        : "ندارد"
                    }
                  />
                )
              ) : isWholeBuilding(property.propertyType) ? (
                <StatTile
                  label="طبقات"
                  value={
                    (property.buildingFloors ?? 0) > 0
                      ? toPersianDigits(property.buildingFloors ?? 0)
                      : "—"
                  }
                />
              ) : (
                <StatTile
                  label="طبقه"
                  value={toPersianDigits(property.floor ?? 0)}
                />
              )}
              <StatTile
                label="کاربری"
                value={formatUsageLabel(property) || "—"}
              />
            </div>

            <dl className="grid flex-1 grid-cols-1 content-start gap-2.5 text-sm">
              <SpecRow
                icon={Building2Icon}
                label="نوع معامله"
                value={
                  property.dealType
                    ? DEAL_TYPE_LABELS[property.dealType]
                    : "—"
                }
              />
              <SpecRow
                icon={Building2Icon}
                label="نوع"
                value={PROPERTY_TYPE_LABELS[property.propertyType]}
              />
              {!isLand(property.propertyType)
                ? property.usageSections?.map((section) => (
                    <SpecRow
                      key={`${section.name}-${section.usage}`}
                      icon={LayersIcon}
                      label={section.name || "بخش"}
                      value={formatUsageSectionDetail(section)}
                    />
                  ))
                : null}
              {isIndustrial(property.propertyType) ? (
                <>
                  {property.industrialStructureType ? (
                    <SpecRow
                      icon={Building2Icon}
                      label="نوع سازه صنعتی"
                      value={
                        labeledEnum(
                          property.industrialStructureType as IndustrialStructureType,
                          INDUSTRIAL_STRUCTURE_TYPE_LABELS,
                        ) ?? "—"
                      }
                    />
                  ) : null}
                  {(property.ceilingHeight ?? 0) > 0 ? (
                    <SpecRow
                      icon={LayersIcon}
                      label="ارتفاع سقف"
                      value={`${toPersianDigits(property.ceilingHeight ?? 0)} متر`}
                    />
                  ) : null}
                  <SpecRow
                    icon={ZapIcon}
                    label="برق سه‌فاز"
                    value={
                      property.hasThreePhasePower
                        ? (property.powerAmperage ?? 0) > 0
                          ? `دارد (${toPersianDigits(property.powerAmperage ?? 0)} آمپر)`
                          : "دارد"
                        : "ندارد"
                    }
                  />
                </>
              ) : null}
              {!isLand(property.propertyType) && !isShop(property.propertyType) ? (
              <>
              <SpecRow
                icon={CarIcon}
                label="پارکینگ"
                value={
                  property.parkingType
                    ? PARKING_TYPE_LABELS[property.parkingType as ParkingType] ??
                      (property.parking ? "دارد" : "ندارد")
                    : property.parking
                      ? "دارد"
                      : "ندارد"
                }
              />
              {!isIndustrial(property.propertyType) &&
              (!isHouseOrVilla(property.propertyType) ||
                villaShowsElevator(property.villaStructureType)) ? (
                <SpecRow
                  icon={ZapIcon}
                  label="آسانسور"
                  value={
                    property.elevator
                      ? property.elevatorType
                        ? ELEVATOR_TYPE_LABELS[property.elevatorType] ??
                          property.elevatorType
                        : "دارد"
                      : "ندارد"
                  }
                />
              ) : null}
              {!isIndustrial(property.propertyType) ? (
                <SpecRow
                  icon={WarehouseIcon}
                  label="انباری"
                  value={property.warehouse ? "دارد" : "ندارد"}
                />
              ) : null}
              </>
              ) : null}
            </dl>

            <div className="mt-auto space-y-3 border-t border-border/60 pt-4">
              <PersonRow
                label="مالک"
                name={owner?.name}
                hint={
                  owner
                    ? owner.contactRestricted || property.ownerPhoneHidden
                      ? "شماره محفوظ"
                      : owner.phone || owner.mobile || "بدون شماره تماس"
                    : "مالکی ثبت نشده است"
                }
                href={owner ? `/customers/${owner.id}` : undefined}
              />
              <PersonRow
                label="مشاور"
                name={consultant?.name}
                hint={
                  consultant
                    ? USER_ROLE_LABELS[consultant.role]
                    : "بدون مشاور"
                }
              />
              {property.fileOwnership === "AGENCY" &&
              (property.followerIds?.length ?? 0) > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {property.followerIds!.map((fid) => {
                    const member = resolveStaffUser(
                      assignees,
                      fid,
                      currentUser,
                    );
                    return (
                      <Badge key={fid} variant="secondary">
                        {member?.name ?? fid}
                      </Badge>
                    );
                  })}
                </div>
              ) : null}
              <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <PhoneIcon className="mt-0.5 size-3.5 shrink-0" />
                <span className="break-words">
                  {property.ownerPhoneHidden || owner?.contactRestricted
                    ? "شماره محفوظ — تماس از طریق مشاور فایل"
                    : owner?.phone ||
                      owner?.mobile ||
                      property.ownerMobile ||
                      "بدون شماره تماس"}
                </span>
              </p>
            </div>
          </div>
        </aside>
      </div>

      <div
        className={cn(
          "grid items-stretch gap-5",
          hasStory ? "lg:grid-cols-12" : "",
        )}
      >
        {hasStory ? (
          <div className="min-w-0 space-y-5 lg:col-span-7 xl:col-span-8">
            {property.publicNotes || property.description ? (
              <Surface title="توضیحات عمومی">
                <p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                  {property.publicNotes || property.description}
                </p>
              </Surface>
            ) : null}
            {property.privateNotes ? (
              <Surface
                title="توضیحات خصوصی"
                hint="فقط برای مشاور این فایل و مدیران"
              >
                <p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                  {property.privateNotes}
                </p>
              </Surface>
            ) : null}
            {hasAmenities ? (
              <Surface title="امکانات">
                <div className="flex flex-wrap gap-2">
                  {property.amenities!.map((item) => (
                    <Badge key={item} variant="secondary">
                      {item}
                    </Badge>
                  ))}
                </div>
              </Surface>
            ) : null}
            {extraDetails.length > 0 ? (
              <Surface title="جزئیات تکمیلی">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
                  {extraDetails.map((item) => (
                    <div
                      key={item.label}
                      className={cn("min-w-0", item.wide && "col-span-2 sm:col-span-3")}
                    >
                      <dt className="text-xs text-muted-foreground">{item.label}</dt>
                      <dd className="mt-0.5 font-medium break-words">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </Surface>
            ) : null}
          </div>
        ) : null}

        <div
          className={cn(
            "min-w-0",
            hasStory ? "lg:col-span-5 xl:col-span-4" : "",
          )}
        >
          <div className="flex h-full min-h-[320px] flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10">
            <div className="space-y-3 p-5 pb-3">
              <h2 className="text-sm font-medium">موقعیت</h2>
              <p className="text-sm leading-6 text-muted-foreground">
                {[property.province, property.city, property.district]
                  .filter(Boolean)
                  .join("، ")}
              </p>
              {property.address ? (
                <p className="text-sm leading-6">{property.address}</p>
              ) : null}
            </div>
            <div className="min-h-[220px] flex-1">
              <MiniMap
                lat={property.coordinates?.lat}
                lng={property.coordinates?.lng}
                className="h-full"
              />
            </div>
          </div>
        </div>
      </div>

      <Separator />

      <section className="space-y-4">
        <div>
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            املاک مشابه
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            آگهی‌های مشابه در همان شهر یا نوع
          </p>
        </div>
        {related.length === 0 ? (
          <EmptyState
            title="ملک مشابهی وجود ندارد"
            description="آگهی مشابهی یافت نشد."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
            {related.map((p, index) => (
              <Link key={p.id} href={`/properties/${p.id}`} className="min-w-0">
                <PropertyCard property={p} index={index} className="h-full" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={deleteOpen}
        variant="danger"
        title="حذف ملک؟"
        description={`«${property.title}» به سطل زباله منتقل می‌شود و تا ۳۰ روز قابل بازیابی است.`}
        confirmText="حذف"
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
      <DivarAdDialog
        property={property}
        open={divarOpen}
        onOpenChange={setDivarOpen}
      />
    </div>
  );
}

function Surface({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
      <div className="mb-3">
        <h2 className="text-sm font-medium">{title}</h2>
        {hint ? (
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/40 px-3 py-2.5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-medium break-words">{value}</p>
    </div>
  );
}

function SpecRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3">
      <dt className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
        <Icon className="size-3.5 shrink-0" />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="max-w-[58%] text-right font-medium break-words text-foreground">
        {value}
      </dd>
    </div>
  );
}

function PersonRow({
  label,
  name,
  hint,
  href,
}: {
  label: string;
  name?: string;
  hint: string;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
        {name ? getInitials(name) || "?" : "?"}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{name || hint}</p>
        {name ? (
          <p className="truncate text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </div>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="flex items-center gap-2 rounded-xl p-1.5 -mx-1.5 transition hover:bg-muted/60"
      >
        {body}
      </Link>
    );
  }

  return <div className="flex items-center gap-2">{body}</div>;
}

function labeledEnum<T extends string>(
  value: T | "" | undefined,
  labels: Record<T, string>,
): string | undefined {
  if (!value) return undefined;
  return labels[value] ?? value;
}

function buildingAgeText(raw?: string): string | undefined {
  if (!raw?.trim()) return undefined;
  if (/^\d{4}$/.test(raw)) return toPersianDigits(raw);
  return BUILDING_AGE_LABELS[raw as BuildingAge] ?? raw;
}

function collectExtraDetails(property: Property): {
  label: string;
  value: string;
  wide?: boolean;
}[] {
  const rows: { label: string; value: string; wide?: boolean }[] = [];
  const push = (label: string, value?: string, wide?: boolean) => {
    if (!value) return;
    rows.push({ label, value, wide });
  };

  push("استان", property.province);
  push("سال ساخت", buildingAgeText(property.buildingAge));
  if (isPreSaleListing(property.propertyType, property.dealType, property.listingMode as ListingMode)) {
    push("نام پروژه", property.projectName);
    push("سازنده", property.developerName);
    push("فاز / بلوک", property.projectPhase);
    push(
      "مرحله ساخت",
      labeledEnum(
        property.constructionProgress as ConstructionStage,
        CONSTRUCTION_STAGE_LABELS,
      ),
    );
    if ((property.progressPercent ?? 0) > 0) {
      push("درصد پیشرفت", `${toPersianDigits(property.progressPercent ?? 0)}٪`);
    }
    const deliveryParts = [
      property.expectedDeliveryJalali
        ? toPersianDigits(property.expectedDeliveryJalali)
        : "",
      labeledEnum(
        property.expectedDeliverySeason as DeliverySeason,
        DELIVERY_SEASON_LABELS,
      ),
    ].filter(Boolean);
    push("تحویل تقریبی", deliveryParts.join(" — ") || undefined);
    if ((property.downPayment ?? 0) > 0) {
      push("بیعانه", formatCurrency(property.downPayment ?? 0));
    }
    if ((property.installmentCount ?? 0) > 0) {
      push("تعداد اقساط", toPersianDigits(property.installmentCount ?? 0));
    }
    push(
      "وضعیت قرارداد",
      labeledEnum(
        property.preSaleContractStatus as PreSaleContractStatus,
        PRE_SALE_CONTRACT_STATUS_LABELS,
      ),
    );
    push(
      "پروانه ساخت",
      property.hasBuildingPermit === true
        ? "دارد"
        : property.hasBuildingPermit === false
          ? "ندارد"
          : undefined,
    );
  }
  if (property.dealType === DealType.RENT) {
    push(
      "نوع قرارداد اجاره",
      labeledEnum(
        property.rentContractType as RentContractType,
        RENT_CONTRACT_TYPE_LABELS,
      ),
    );
    push(
      "موضوع اجاره",
      labeledEnum(
        property.commercialRentSubject as CommercialRentSubject,
        COMMERCIAL_RENT_SUBJECT_LABELS,
      ),
    );
    push(
      "وضعیت تخلیه",
      labeledEnum(property.vacancyStatus as VacancyStatus, VACANCY_STATUS_LABELS),
    );
    push(
      "مدت قرارداد",
      labeledEnum(property.leaseDuration as LeaseDuration, LEASE_DURATION_LABELS),
    );
    push(
      "مبله",
      labeledEnum(property.furnishing as Furnishing, FURNISHING_LABELS),
    );
    if (property.rentConvertible) {
      push("تبدیل رهن و اجاره", "دارد");
      if ((property.conversionRate ?? 0) > 0) {
        push(
          "نرخ تبدیل",
          `هر ۱۰۰ میلیون رهن ≈ ${formatCurrency(property.conversionRate ?? 0)} اجاره`,
        );
      }
    }
    if ((property.monthlyCharge ?? 0) > 0) {
      push("شارژ ماهانه", formatCurrency(property.monthlyCharge ?? 0));
    }
    push(
      "موعد پرداخت اجاره",
      labeledEnum(property.rentPaymentDue as RentPaymentDue, RENT_PAYMENT_DUE_LABELS),
    );
    push(
      "حیوان خانگی",
      labeledEnum(property.petsAllowed as PetsAllowed, PETS_ALLOWED_LABELS),
    );
    push(
      "پرداخت‌کننده قبوض",
      labeledEnum(property.utilitiesPayer as UtilitiesPayer, UTILITIES_PAYER_LABELS),
    );
  }
  if (isHouseOrVilla(property.propertyType)) {
    push(
      "نوع سازه",
      labeledEnum(
        property.villaStructureType as VillaStructureType,
        VILLA_STRUCTURE_TYPE_LABELS,
      ),
    );
    push(
      "موقعیت ملک",
      labeledEnum(
        normalizeLegacyCornerPlacement(property.villaPosition as VillaPosition),
        VILLA_POSITION_LABELS,
      ),
    );
  } else if (isShop(property.propertyType)) {
    if ((property.shopFrontage ?? 0) > 0) {
      push("عرض دهنه", `${toPersianDigits(property.shopFrontage ?? 0)} متر`);
    }
    push(
      "طبقه",
      labeledEnum(property.shopFloor as ShopFloor, SHOP_FLOOR_LABELS),
    );
    push(
      "موقعیت",
      labeledEnum(property.shopPlacement as ShopPlacement, SHOP_PLACEMENT_LABELS),
    );
    push("نوع حق", labeledEnum(property.shopTenure as ShopTenure, SHOP_TENURE_LABELS));
    push(
      "وضعیت کسب",
      labeledEnum(property.shopOccupancy as ShopOccupancy, SHOP_OCCUPANCY_LABELS),
    );
    push("شماره واحد", property.unitNumber);
  } else if (isLand(property.propertyType)) {
    if ((property.landDepth ?? 0) > 0) {
      push("طول / عمق", `${toPersianDigits(property.landDepth ?? 0)} متر`);
    }
    if ((property.passageWidth ?? 0) > 0) {
      push("عرض گذر", `${toPersianDigits(property.passageWidth ?? 0)} متر`);
    }
    if ((property.occupancyRatio ?? 0) > 0) {
      push("سطح اشغال", `${toPersianDigits(property.occupancyRatio ?? 0)}٪`);
    }
    if ((property.allowedFloors ?? 0) > 0) {
      push("طبقات مجاز", toPersianDigits(property.allowedFloors ?? 0));
    }
    push(
      "موقعیت قرارگیری",
      labeledEnum(property.landPlacement as LandPlacement, LAND_PLACEMENT_LABELS),
    );
    push(
      "کاربری طبق طرح",
      labeledEnum(property.landUseType as LandUseType, LAND_USE_TYPE_LABELS),
    );
    if (property.hasMunicipalCorrection) {
      push(
        "اصلاحی شهرداری",
        (property.municipalCorrectionArea ?? 0) > 0
          ? `${toPersianDigits(property.municipalCorrectionArea ?? 0)} متر`
          : "دارد",
      );
    }
    if (property.hasDilapidatedBuilding) {
      push(
        "بنای کلنگی",
        (property.existingBuildingArea ?? 0) > 0
          ? `${toPersianDigits(property.existingBuildingArea ?? 0)} متر`
          : "دارد",
      );
    }
    if (property.exchangeable) push("قابل معاوضه", "بله");
    if (property.hasThreePhasePower) push("برق سه‌فاز", "دارد");
    if (property.commercialGroundFloor) push("همکف تجاری", "بله");
    if (
      property.landUseType === "OFFICE" &&
      property.requiredParkingCount != null
    ) {
      push("پارکینگ مورد نیاز", toPersianDigits(property.requiredParkingCount));
    }
    if (property.landSuitabilities?.length) {
      push(
        "مناسب برای",
        property.landSuitabilities
          .map((item) => LAND_SUITABILITY_LABELS[item as LandSuitability] ?? item)
          .join("، "),
      );
    }
    push(
      "پروانه ساخت",
      labeledEnum(
        property.constructionPermit as ConstructionPermitType,
        CONSTRUCTION_PERMIT_LABELS,
      ),
    );
  } else if (isIndustrial(property.propertyType)) {
    push(
      "نوع سازه صنعتی",
      labeledEnum(
        property.industrialStructureType as IndustrialStructureType,
        INDUSTRIAL_STRUCTURE_TYPE_LABELS,
      ),
    );
    if ((property.ceilingHeight ?? 0) > 0) {
      push("ارتفاع سقف", `${toPersianDigits(property.ceilingHeight ?? 0)} متر`);
    }
    if (property.hasThreePhasePower) {
      push(
        "برق سه‌فاز",
        (property.powerAmperage ?? 0) > 0
          ? `دارد (${toPersianDigits(property.powerAmperage ?? 0)} آمپر)`
          : "دارد",
      );
    }
  } else {
    push(
      "طبقات ساختمان",
      property.buildingFloors != null
        ? toPersianDigits(property.buildingFloors)
        : undefined,
    );
    push("واحد در طبقه", property.unitsPerFloor);
  }
  if (!isShop(property.propertyType) && !isIndustrial(property.propertyType)) {
    push(
      "سبک معماری",
      labeledEnum(property.architectureStyle as ArchitectureStyle, ARCHITECTURE_STYLE_LABELS),
    );
  }
  if (!isIndustrial(property.propertyType)) {
    push(
      "نما",
      labeledEnum(property.facadeMaterial as FacadeMaterial, FACADE_MATERIAL_LABELS),
    );
    push(
      "کف",
      labeledEnum(property.flooringType as FlooringType, FLOORING_TYPE_LABELS),
    );
  }
  if (!isShop(property.propertyType)) {
    if (!isIndustrial(property.propertyType)) {
      push(
        "کابینت",
        labeledEnum(property.cabinetType as CabinetType, CABINET_TYPE_LABELS),
      );
    }
    push(
      "وضعیت",
      labeledEnum(property.propertyCondition as PropertyCondition, PROPERTY_CONDITION_LABELS),
    );
  }
  if (
    !isHouseOrVilla(property.propertyType) &&
    !isLand(property.propertyType) &&
    !isShop(property.propertyType) &&
    !isIndustrial(property.propertyType)
  ) {
    push(
      "جهت واحد",
      labeledEnum(property.unitPosition as UnitPosition, UNIT_POSITION_LABELS),
    );
  }
  push(
    "جهت ملک",
    labeledEnum(property.orientation as PropertyOrientation, PROPERTY_ORIENTATION_LABELS),
  );
  push(
    property.dealType === DealType.RENT
      ? "زمان تخلیه / تحویل به مستأجر"
      : isShop(property.propertyType)
        ? "زمان تخلیه / واگذاری"
        : "تحویل",
    labeledEnum(property.deliveryStatus as DeliveryStatus, DELIVERY_STATUS_LABELS),
  );
  if (property.deedStatuses?.length) {
    push(
      deedStatusesDisplayLabel(property.propertyType),
      property.deedStatuses
        .map((status) => DEED_STATUS_LABELS[status as DeedStatus] ?? status)
        .join("، "),
    );
  }
  push("نام مالک", property.ownerName);
  if (property.ownerPhoneHidden) {
    push("موبایل مالک", "شماره محفوظ — تماس از طریق مشاور فایل");
  } else {
    push("موبایل مالک", property.ownerMobile);
  }
  push("آدرس کامل", property.fullAddress, true);
  return rows;
}

const MiniMapView = dynamic(
  () => import("@/components/map/Map").then((m) => m.Map),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[220px] items-center justify-center bg-muted">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
      </div>
    ),
  },
);

function MiniMap({
  lat,
  lng,
  className,
}: {
  lat?: number;
  lng?: number;
  className?: string;
}) {
  const hasCoords = typeof lat === "number" && typeof lng === "number";
  if (!hasCoords) {
    return (
      <div
        className={cn(
          "relative flex min-h-[220px] items-center justify-center overflow-hidden bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-900",
          className,
        )}
      >
        <MapPinIcon className="size-7 text-primary" />
        <div className="absolute bottom-2 left-2 rounded-md bg-black/55 px-2 py-0.5 text-[11px] text-white backdrop-blur-sm">
          بدون مختصات
        </div>
      </div>
    );
  }
  return (
    <div className={cn("relative min-h-[220px] overflow-hidden", className)}>
      <MiniMapView
        interactive={false}
        center={[lng!, lat!]}
        zoom={15}
        clustering={false}
        showLegend={false}
        showControls={false}
        markers={[
          {
            id: "property",
            lat: lat!,
            lng: lng!,
            color: "#9B2C3A",
            title: "موقعیت ملک",
          },
        ]}
      />
      <div className="pointer-events-none absolute bottom-2 left-2 z-10 max-w-[calc(100%-1rem)] truncate rounded-md bg-background/80 px-2 py-0.5 text-[11px] text-foreground backdrop-blur-sm">
        {lat!.toFixed(4)}, {lng!.toFixed(4)}
      </div>
    </div>
  );
}
