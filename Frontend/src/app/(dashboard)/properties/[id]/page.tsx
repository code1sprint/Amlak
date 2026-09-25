"use client";

/**
 * AMLAK CRM — Property Detail Page
 * --------------------------------
 * Full property profile: gallery, key info cards (price/specs/location),
 * description, owner & consultant assignment, a mini map placeholder, and
 * related properties in the same city/type.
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
  HandshakeIcon,
  ImagesIcon,
  LayersIcon,
  MapPinIcon,
  MaximizeIcon,
  MegaphoneIcon,
  PencilIcon,
  PhoneIcon,
  PrinterIcon,
  Trash2Icon,
  UserIcon,
  WarehouseIcon,
  ZapIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  PROPERTY_STATUS_COLORS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  USAGE_TYPE_LABELS,
  DEAL_TYPE_LABELS,
  ELEVATOR_TYPE_LABELS,
  USER_ROLE_LABELS,
} from "@/constants";
import { formatRoomsBreakdown } from "@/lib/property-rooms";
import { formatUsageLabel } from "@/lib/property-usage";
import type { Customer, Property, User } from "@/types";
import { PermissionAction, PermissionModule, UserRole } from "@/types";
import * as propertyService from "@/services/property-service";
import * as customerService from "@/services/customer-service";
import { usePropertyStore } from "@/store/property-store";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import {
  EmptyState,
  ListSkeleton,
  PageHeader,
  SectionCard,
  StatusBadge,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatCurrency, formatDate, getInitials } from "@/utils/format";
import { PropertyGallery } from "@/modules/properties/property-gallery";
import { PropertyCard } from "@/modules/properties/property-card";
import { DivarAdDialog } from "@/modules/properties/divar-ad-dialog";
import {
  buildCreateDealHref,
  isPropertyOpenForDeal,
} from "@/modules/deals/deal-entry";

export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();

  const deleteProperty = usePropertyStore((s) => s.deleteProperty);

  const users = useUserStore((s) => s.users);
  const fetchUsers = useUserStore((s) => s.fetchUsers);
  const currentUser = useUserStore((s) => s.currentUser);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);

  const canUpdate = hasPermission(PermissionModule.PROPERTIES, PermissionAction.UPDATE);
  const canDelete = hasPermission(PermissionModule.PROPERTIES, PermissionAction.DELETE);
  const canCopy = hasPermission(PermissionModule.PROPERTIES, PermissionAction.COPY);
  const canDownload = hasPermission(PermissionModule.PROPERTIES, PermissionAction.DOWNLOAD);
  const canPrint = hasPermission(PermissionModule.PROPERTIES, PermissionAction.PRINT);
  const canCreateDeal = hasPermission(PermissionModule.DEALS, PermissionAction.CREATE);

  const [property, setProperty] = React.useState<Property | null>(null);
  const [owner, setOwner] = React.useState<Customer | null>(null);
  const [related, setRelated] = React.useState<Property[]>([]);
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
    void fetchUsers();
    void fetchPermissions();
    void loadProperty();
  }, [fetchUsers, fetchPermissions, loadProperty]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  const consultant = React.useMemo<User | undefined>(
    () => users.find((u) => u.id === property?.consultantId),
    [users, property],
  );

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

  const hasRental = property.mortgage > 0 || property.rent > 0;

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <PageHeader
        title={property.title}
        description={[
          PROPERTY_TYPE_LABELS[property.propertyType],
          formatUsageLabel(property),
        ]
          .filter(Boolean)
          .join(" · ")}
        breadcrumbs={[
          { label: "خانه", href: "/dashboard" },
          { label: "املاک", href: "/properties" },
          { label: property.code },
        ]}
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              nativeButton={false}
              render={<Link href="/properties" />}
            >
              <ArrowRightIcon className="rtl:rotate-180" />
              بازگشت
            </Button>
            {canCreateDeal && isPropertyOpenForDeal(property.status) ? (
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                nativeButton={false}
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
              </Button>
            ) : null}
            {canCopy && property.canFullManage ? (
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => setDivarOpen(true)}
              >
                <MegaphoneIcon />
                کپی آگهی دیوار
              </Button>
            ) : null}
            {canDownload &&
            property.canFullManage &&
            (property.images?.length ?? 0) > 0 ? (
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                disabled={downloadingImages}
                onClick={() => void handleDownloadImages()}
              >
                <ImagesIcon />
                دانلود عکس‌ها
              </Button>
            ) : null}
            {canPrint && property.canFullManage ? (
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                nativeButton={false}
                render={<Link href={`/properties/${property.id}/sheet`} />}
              >
                <PrinterIcon />
                برگه PDF
              </Button>
            ) : null}
            {canUpdate && property.canManage ? (
              <Button
                className="w-full sm:w-auto"
                nativeButton={false}
                render={<Link href={`/properties/${property.id}/edit`} />}
              >
                <PencilIcon />
                ویرایش
              </Button>
            ) : null}
            {canDelete && property.canFullManage ? (
              <Button
                variant="destructive"
                className="w-full sm:w-auto"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2Icon />
                حذف
              </Button>
            ) : null}
          </div>
        }
      />

      {currentUser?.role === UserRole.SUPER_ADMIN &&
      property.originalConsultantName ? (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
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

      {/* Header banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5"
      >
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary sm:size-12">
            <Building2Icon className="size-5 sm:size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h2 className="font-heading text-lg font-semibold break-words sm:text-xl">
                {property.title}
              </h2>
              <Badge variant="secondary">{property.code}</Badge>
              {property.dealType ? (
                <Badge variant="outline">
                  {DEAL_TYPE_LABELS[property.dealType]}
                </Badge>
              ) : null}
              {property.isConfidential ? (
                <Badge variant="destructive">محرمانه</Badge>
              ) : null}
              {property.fileOwnership === "AGENCY" ? (
                <Badge variant="outline">فایل آژانس</Badge>
              ) : property.fileOwnership === "CONSULTANT" ? (
                <Badge variant="outline">فایل شخصی</Badge>
              ) : null}
            </div>
            <p className="mt-1 flex items-start gap-1 text-sm text-muted-foreground sm:mt-0.5 sm:items-center">
              <MapPinIcon className="mt-0.5 size-3.5 shrink-0 sm:mt-0" />
              <span className="break-words">
                {[property.city, property.district]
                  .filter(Boolean)
                  .join("، ")}
              </span>
            </p>
          </div>
        </div>
        <div className="shrink-0 self-start sm:self-auto">
          <StatusBadge
            status={property.status}
            label={PROPERTY_STATUS_LABELS[property.status]}
            colorClassName={PROPERTY_STATUS_COLORS[property.status]}
          />
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-3">
        {/* Gallery */}
        <div className="min-w-0 xl:col-span-2">
          <PropertyGallery
            images={property.images}
            coverIndex={property.coverImageIndex}
            title={property.title}
            propertyType={property.propertyType}
          />
        </div>

        {/* Specs & Location (stacked vertically next to the gallery) */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-1 xl:space-y-0">
          {/* Specs */}
          <SectionCard title="مشخصات">
            <dl className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2 sm:gap-3">
              <SpecRow
                icon={Building2Icon}
                label="نوع معامله"
                value={
                  property.dealType
                    ? DEAL_TYPE_LABELS[property.dealType]
                    : "—"
                }
              />
              <SpecRow icon={Building2Icon} label="نوع" value={PROPERTY_TYPE_LABELS[property.propertyType]} />
              <SpecRow
                icon={Building2Icon}
                label="کاربری"
                value={formatUsageLabel(property) || "—"}
              />
              {property.usageSections && property.usageSections.length > 0
                ? property.usageSections.map((section) => (
                    <SpecRow
                      key={`${section.name}-${section.usage}`}
                      icon={LayersIcon}
                      label={section.name || "بخش"}
                      value={
                        section.usage
                          ? USAGE_TYPE_LABELS[section.usage] ?? section.usage
                          : "—"
                      }
                    />
                  ))
                : null}
              <SpecRow icon={MaximizeIcon} label="متراژ" value={`${property.area} مترمربع`} />
              <SpecRow icon={LayersIcon} label="طبقه" value={String(property.floor ?? 0)} />
              <SpecRow
                icon={UserIcon}
                label="اتاق"
                value={formatRoomsBreakdown(property.rooms, property.masterRooms)}
              />
              <SpecRow icon={CarIcon} label="پارکینگ" value={property.parking ? "دارد" : "ندارد"} />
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
              <SpecRow icon={WarehouseIcon} label="انباری" value={property.warehouse ? "دارد" : "ندارد"} />
            </dl>
          </SectionCard>

          {/* Location */}
          <SectionCard title="موقعیت">
            <dl className="space-y-3 text-sm">
              <SpecRow icon={MapPinIcon} label="شهر" value={property.city} />
              <SpecRow icon={MapPinIcon} label="منطقه" value={property.district || "—"} />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">آدرس</p>
                <p className="text-sm font-medium break-words">{property.address}</p>
              </div>
            </dl>
            <div className="mt-3 min-w-0">
              <MiniMap lat={property.coordinates?.lat} lng={property.coordinates?.lng} />
            </div>
          </SectionCard>
        </div>
      </div>

      {/* Key info cards */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        {/* Price card (moved below the gallery, replacing the former specs & location cards) */}
        <SectionCard title="قیمت‌گذاری" className="min-w-0 lg:col-span-2">
          <div className="space-y-3">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {hasRental ? "اجاره ماهانه" : "قیمت کل"}
              </p>
              <p className="font-heading text-xl font-bold break-words text-foreground sm:text-2xl">
                {formatCurrency(hasRental ? property.rent : property.price)}
              </p>
            </div>
            {hasRental ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0 rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">ودیعه (رهن)</p>
                  <p className="text-sm font-semibold break-words">
                    {formatCurrency(property.mortgage)}
                  </p>
                </div>
                <div className="min-w-0 rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">قیمت فروش</p>
                  <p className="text-sm font-semibold break-words">
                    {formatCurrency(property.price)}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs break-words text-muted-foreground">
                {formatCurrency(property.price, false)}
              </p>
            )}
          </div>
        </SectionCard>

        {/* Assignment */}
        <SectionCard title="اطلاعات واگذاری" className="min-w-0">
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-xs text-muted-foreground">مالک</p>
              {owner ? (
                <Link
                  href={`/customers/${owner.id}`}
                  className="flex items-center gap-2 rounded-lg p-2 transition hover:bg-muted"
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {getInitials(owner.name) || "?"}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{owner.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {owner.contactRestricted || property.ownerPhoneHidden
                        ? "شماره محفوظ"
                        : owner.phone || owner.mobile || "بدون شماره تماس"}
                    </p>
                  </div>
                </Link>
              ) : (
                <p className="text-sm text-muted-foreground">مالکی ثبت نشده است</p>
              )}
            </div>
            <div>
              <p className="mb-1.5 text-xs text-muted-foreground">مشاور</p>
              {consultant ? (
                <div className="flex items-center gap-2">
                  <Avatar className="shrink-0">
                    <AvatarFallback>{getInitials(consultant.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{consultant.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {USER_ROLE_LABELS[consultant.role]}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">بدون مشاور</p>
              )}
            </div>
            {property.fileOwnership === "AGENCY" &&
            (property.followerIds?.length ?? 0) > 0 ? (
              <div>
                <p className="mb-1.5 text-xs text-muted-foreground">
                  همکاران تیم
                </p>
                <div className="flex flex-wrap gap-2">
                  {property.followerIds!.map((fid) => {
                    const member = users.find((u) => u.id === fid);
                    return (
                      <Badge key={fid} variant="secondary">
                        {member?.name ?? fid}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            ) : null}
            <div className="flex items-start gap-1.5 pt-1 text-xs text-muted-foreground">
              <PhoneIcon className="mt-0.5 size-3.5 shrink-0" />
              <span className="break-words">
                {property.ownerPhoneHidden || owner?.contactRestricted
                  ? "شماره محفوظ — تماس از طریق مشاور فایل"
                  : owner?.phone || owner?.mobile || property.ownerMobile || "بدون شماره تماس"}
              </span>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Description */}
      {property.publicNotes || property.description ? (
        <SectionCard title="توضیحات عمومی" className="min-w-0">
          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
            {property.publicNotes || property.description}
          </p>
        </SectionCard>
      ) : null}

      {property.privateNotes ? (
        <SectionCard
          title="توضیحات خصوصی"
          description="فقط برای مشاور این فایل و مدیران قابل مشاهده است"
          className="min-w-0"
        >
          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
            {property.privateNotes}
          </p>
        </SectionCard>
      ) : null}

      {property.amenities && property.amenities.length > 0 ? (
        <SectionCard title="امکانات" className="min-w-0">
          <div className="flex flex-wrap gap-2">
            {property.amenities.map((item) => (
              <Badge key={item} variant="secondary">
                {item}
              </Badge>
            ))}
          </div>
        </SectionCard>
      ) : null}

      {property.ownerName || property.province ? (
        <SectionCard title="جزئیات تکمیلی" className="min-w-0">
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
            {property.province ? (
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">استان</p>
                <p className="font-medium break-words">{property.province}</p>
              </div>
            ) : null}
            {property.ownerName ? (
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">نام مالک</p>
                <p className="font-medium break-words">{property.ownerName}</p>
              </div>
            ) : null}
            {property.ownerPhoneHidden ? (
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">موبایل مالک</p>
                <p className="font-medium break-words text-muted-foreground">
                  شماره محفوظ — تماس از طریق مشاور فایل
                </p>
              </div>
            ) : property.ownerMobile ? (
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">موبایل مالک</p>
                <p className="font-medium break-all">
                  <span dir="ltr" className="inline-block">
                    {property.ownerMobile}
                  </span>
                </p>
              </div>
            ) : null}
            {property.fullAddress ? (
              <div className="min-w-0 sm:col-span-2 xl:col-span-3">
                <p className="text-xs text-muted-foreground">آدرس کامل</p>
                <p className="font-medium break-words">{property.fullAddress}</p>
              </div>
            ) : null}
          </dl>
        </SectionCard>
      ) : null}

      {/* Related properties */}
      <SectionCard
        title="املاک مشابه"
        description="آگهی‌های مشابه در همان شهر یا نوع"
        className="min-w-0"
      >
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
      </SectionCard>

      {/* Edit is a dedicated page */}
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

/* -------------------------------------------------------------------------- */
/* Spec row helper                                                             */
/* -------------------------------------------------------------------------- */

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
    <div className="flex min-w-0 items-start justify-between gap-2 sm:items-center sm:gap-3">
      <dt className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
        <Icon className="size-3.5 shrink-0" />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="max-w-[55%] text-right font-medium break-words text-foreground">
        {value}
      </dd>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Mini map (MapLibre)                                                         */
/* -------------------------------------------------------------------------- */

const MiniMapView = dynamic(
  () => import("@/components/map/Map").then((m) => m.Map),
  {
    ssr: false,
    loading: () => (
      <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-muted sm:aspect-[16/9] xl:aspect-[16/7]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
      </div>
    ),
  },
);

function MiniMap({ lat, lng }: { lat?: number; lng?: number }) {
  const hasCoords = typeof lat === "number" && typeof lng === "number";
  if (!hasCoords) {
    return (
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-slate-200 to-slate-300 ring-1 ring-foreground/10 sm:aspect-[16/9] xl:aspect-[16/7] dark:from-slate-800 dark:to-slate-900">
        <MapPinIcon className="size-7 text-primary" />
        <div className="absolute bottom-2 left-2 rounded-md bg-black/55 px-2 py-0.5 text-[11px] text-white backdrop-blur-sm">
          بدون مختصات
        </div>
      </div>
    );
  }
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-lg ring-1 ring-foreground/10 sm:aspect-[16/9] xl:aspect-[16/7]">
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
            color: "#480010",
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
