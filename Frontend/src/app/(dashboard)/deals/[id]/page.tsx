"use client";

/**
 * AMLAK CRM — Deal detail (Step 3: stable detail + edit + transitions)
 */

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  FileUpIcon,
  HandshakeIcon,
  Loader2Icon,
  PencilIcon,
  ShieldOffIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";

import {
  COMMISSION_SETTLEMENT_LABELS,
  DEAL_CONTRACT_KIND_LABELS,
  DEAL_CONTRACT_STATUS_LABELS,
  DEAL_DOCUMENT_TYPE_LABELS,
  DEAL_PARTY_ROLE_LABELS,
  DEAL_STATUS_COLORS,
  DEAL_STATUS_LABELS,
  DEAL_TYPE_LABELS,
  PermissionAction,
  PermissionModule,
} from "@/constants";
import {
  DealDocumentType,
  DealStatus,
  DealType,
  type Customer,
  type Deal,
  type User,
} from "@/types";
import * as customerService from "@/services/customer-service";
import * as dealService from "@/services/deal-service";
import * as propertyService from "@/services/property-service";
import { ApiError, openAuthenticatedMedia } from "@/services/http-client";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import {
  ConfirmDialog,
  EmptyState,
  ListSkeleton,
  PageHeader,
  SectionCard,
  StatusBadge,
  type Breadcrumb,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { canOperateDealOnProperty } from "@/modules/deals/deal-entry";
import { DealEditDialog } from "@/modules/deals/deal-edit-dialog";
import { localizeDealApiError } from "@/modules/deals/deal-schema";
import {
  DealCancelDialog,
  DealCloseConfirmDialog,
} from "@/modules/deals/deal-transition-dialogs";
import {
  allowedDealTransitions,
  isDealTerminal,
  transitionBlockers,
} from "@/modules/deals/deal-transitions";
import { formatCurrency } from "@/utils/format";
import { formatJalali, formatJalaliDateTime } from "@/lib/jalali";

function toastDealError(err: unknown, fallback: string) {
  const raw =
    err instanceof ApiError
      ? err.message
      : err instanceof Error
        ? err.message
        : fallback;
  toast.error(localizeDealApiError(raw));
}

export default function DealDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const currentUser = useUserStore((s) => s.currentUser);
  const users = useUserStore((s) => s.assignees);
  const fetchUsers = useUserStore((s) => s.fetchAssignees);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const permissions = usePermissionStore((s) => s.permissions);
  const activeRole = usePermissionStore((s) => s.activeRole);

  const [deal, setDeal] = React.useState<Deal | null>(null);
  const [listingConsultantId, setListingConsultantId] = React.useState("");
  const [customers, setCustomers] = React.useState<Record<string, Customer>>(
    {},
  );
  const [loading, setLoading] = React.useState(true);
  const [forbidden, setForbidden] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [closeConfirmOpen, setCloseConfirmOpen] = React.useState(false);

  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState("");

  const [uploadType, setUploadType] = React.useState<DealDocumentType>(
    DealDocumentType.CONTRACT,
  );

  React.useEffect(() => {
    void fetchPermissions();
    void fetchUsers();
  }, [fetchPermissions, fetchUsers]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  const canView = React.useMemo(
    () => hasPermission(PermissionModule.DEALS, PermissionAction.VIEW),
    [hasPermission, activeRole, permissions],
  );
  const canUpdate = React.useMemo(
    () => hasPermission(PermissionModule.DEALS, PermissionAction.UPDATE),
    [hasPermission, activeRole, permissions],
  );
  const canDelete = React.useMemo(
    () => hasPermission(PermissionModule.DEALS, PermissionAction.DELETE),
    [hasPermission, activeRole, permissions],
  );
  const canReassign = React.useMemo(
    () => hasPermission(PermissionModule.DEALS, PermissionAction.REASSIGN),
    [hasPermission, activeRole, permissions],
  );

  const load = React.useCallback(async () => {
    setLoading(true);
    setForbidden(false);
    try {
      const d = await dealService.getDealById(id);
      setDeal(d);
      if (d?.propertyId) {
        try {
          const prop = await propertyService.getPropertyById(d.propertyId);
          setListingConsultantId(prop?.consultantId ?? "");
        } catch {
          setListingConsultantId("");
        }
      } else {
        setListingConsultantId("");
      }
      if (d?.parties?.length) {
        const map: Record<string, Customer> = {};
        await Promise.all(
          d.parties.map(async (p) => {
            try {
              const c = await customerService.getCustomerById(p.customerId);
              if (c) map[p.customerId] = c;
            } catch {
              /* ignore missing customer */
            }
          }),
        );
        setCustomers(map);
      } else {
        setCustomers({});
      }
    } catch (err) {
      setDeal(null);
      setListingConsultantId("");
      if (err instanceof ApiError && err.status === 403) {
        setForbidden(true);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  React.useEffect(() => {
    if (canView) void load();
  }, [canView, load]);

  const consultantName = React.useMemo(() => {
    if (!deal) return "—";
    return (
      users.find((u: User) => u.id === deal.primaryConsultantId)?.name ?? "—"
    );
  }, [deal, users]);

  const terminal = deal ? isDealTerminal(deal.status) : false;
  const canCloseDeal = canOperateDealOnProperty(
    listingConsultantId || undefined,
    currentUser?.id,
    currentUser?.role,
  );
  const nextStatuses = deal
    ? allowedDealTransitions(deal.status).filter(
        (st) => st !== DealStatus.CLOSED || canCloseDeal,
      )
    : [];
  const editable = canUpdate && deal && !terminal;

  async function runTransition(toStatus: DealStatus, reason?: string) {
    if (!deal) return;
    setBusy(true);
    try {
      const updated = await dealService.transitionDeal(deal.id, {
        toStatus,
        cancelReason: reason,
      });
      setDeal(updated);
      toast.success(`وضعیت به «${DEAL_STATUS_LABELS[toStatus]}» تغییر کرد`);
    } catch (err) {
      toastDealError(err, "خطا در تغییر وضعیت");
    } finally {
      setBusy(false);
      setCancelOpen(false);
      setCancelReason("");
      setCloseConfirmOpen(false);
    }
  }

  function onSelectTransition(toStatus: DealStatus) {
    if (!deal) return;

    if (toStatus === DealStatus.CANCELLED) {
      setCancelOpen(true);
      return;
    }

    const blockers = transitionBlockers(deal, toStatus);
    if (blockers.length > 0) {
      toast.error(blockers[0]);
      if (
        blockers.some(
          (b) =>
            b.includes("مبلغ") ||
            b.includes("رهن") ||
            b.includes("قرارداد"),
        )
      ) {
        setEditOpen(true);
      }
      return;
    }

    if (toStatus === DealStatus.CLOSED) {
      setCloseConfirmOpen(true);
      return;
    }

    void runTransition(toStatus);
  }

  async function onUpload(file: File | null) {
    if (!deal || !file) return;
    setBusy(true);
    try {
      let uploadFile = file;
      if (file.type.startsWith("image/")) {
        toast.message("در حال آماده‌سازی تصویر...");
        const { compressImageToWebP, persianErrorMessage } = await import(
          "@/lib/image"
        );
        try {
          const optimized = await compressImageToWebP(file);
          uploadFile = optimized.file;
          URL.revokeObjectURL(optimized.previewUrl);
        } catch (err) {
          toast.error(persianErrorMessage(err));
          return;
        }
      } else if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
      ) {
        toast.error("فقط PDF یا تصویر (JPEG/PNG/WebP) مجاز است.");
        return;
      }
      const updated = await dealService.uploadDealDocument(
        deal.id,
        uploadFile,
        uploadType,
      );
      setDeal(updated);
      toast.success("فایل پیوست شد");
    } catch (err) {
      toastDealError(err, "آپلود ناموفق بود");
    } finally {
      setBusy(false);
    }
  }

  async function onDeleteDoc(docId: string) {
    if (!deal) return;
    setBusy(true);
    try {
      const updated = await dealService.deleteDealDocument(deal.id, docId);
      setDeal(updated);
      toast.success("فایل حذف شد");
    } catch (err) {
      toastDealError(err, "حذف ناموفق بود");
    } finally {
      setBusy(false);
    }
  }

  async function onDeleteDeal() {
    if (!deal) return;
    setBusy(true);
    try {
      await dealService.deleteDeal(deal.id);
      toast.success("به سطل زباله منتقل شد");
      router.push("/deals");
    } catch (err) {
      toastDealError(err, "حذف ناموفق بود");
      setBusy(false);
      setDeleteOpen(false);
    }
  }

  async function onReassign(consultantId: string) {
    if (!deal || consultantId === deal.primaryConsultantId) return;
    setBusy(true);
    try {
      const updated = await dealService.updateDeal(deal.id, {
        primaryConsultantId: consultantId,
      });
      setDeal(updated);
      toast.success("مشاور مسئول به‌روز شد");
    } catch (err) {
      toastDealError(err, "انتقال مالکیت ناموفق بود");
    } finally {
      setBusy(false);
    }
  }

  const breadcrumbs: Breadcrumb[] = [
    { label: "خانه", href: "/dashboard" },
    { label: "معاملات", href: "/deals" },
    { label: deal?.code ?? "جزئیات" },
  ];

  if (!canView) {
    return (
      <EmptyState
        icon={ShieldOffIcon}
        title="دسترسی ندارید"
        description="مجوز مشاهده معاملات برای نقش شما فعال نیست."
      />
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="معامله"
          description="در حال بارگذاری…"
          breadcrumbs={breadcrumbs}
        />
        <ListSkeleton items={4} />
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="space-y-4">
        <PageHeader title="بدون دسترسی" breadcrumbs={breadcrumbs} />
        <EmptyState
          icon={ShieldOffIcon}
          title="دسترسی به این معامله ندارید"
          description="فقط مشاور مسئول، همکاران پرونده، یا مدیر می‌توانند این معامله را ببینند."
          action={
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/deals" />}
            >
              <ArrowRightIcon className="size-4" />
              بازگشت به لیست
            </Button>
          }
        />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="space-y-4">
        <PageHeader title="معامله یافت نشد" breadcrumbs={breadcrumbs} />
        <EmptyState
          icon={HandshakeIcon}
          title="معامله یافت نشد"
          description="ممکن است حذف شده باشد یا شناسه نادرست باشد."
          action={
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/deals" />}
            >
              <ArrowRightIcon className="size-4" />
              بازگشت به لیست
            </Button>
          }
        />
      </div>
    );
  }

  const isRent = deal.type === DealType.RENT;
  const amount = isRent
    ? deal.financials.mortgageAmount || deal.financials.rentAmount
    : deal.financials.agreedPrice;

  const canDeleteNow =
    canDelete &&
    (deal.status === DealStatus.OPEN ||
      deal.status === DealStatus.CANCELLED);

  return (
    <div className="space-y-6">
      <PageHeader
        title={deal.title || deal.code}
        description={`${deal.code} · ${DEAL_TYPE_LABELS[deal.type]}`}
        breadcrumbs={breadcrumbs}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/deals" />}
            >
              <ArrowRightIcon className="size-4" />
              لیست معاملات
            </Button>
            {editable ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setEditOpen(true)}
              >
                <PencilIcon className="size-4" />
                ویرایش
              </Button>
            ) : null}
            {canDeleteNow ? (
              <Button
                variant="destructive"
                size="sm"
                disabled={busy}
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2Icon className="size-4" />
                حذف
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge
          status={deal.status}
          label={DEAL_STATUS_LABELS[deal.status]}
          colorClassName={DEAL_STATUS_COLORS[deal.status]}
        />
        <Badge variant="outline">{DEAL_TYPE_LABELS[deal.type]}</Badge>
        {amount != null ? (
          <span className="text-sm font-medium">{formatCurrency(amount)}</span>
        ) : null}
        <span className="text-sm text-muted-foreground">
          مشاور: {consultantName}
        </span>
        {canReassign ? (
          <Select
            value={deal.primaryConsultantId}
            onValueChange={(v) => {
              if (v) void onReassign(v);
            }}
            disabled={busy}
            items={users.map((u) => ({ value: u.id, label: u.name }))}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="انتقال مالکیت" />
            </SelectTrigger>
            <SelectContent>
              {users.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        <span className="text-sm text-muted-foreground">
          به‌روزرسانی: {formatJalaliDateTime(deal.updatedAt)}
        </span>
      </div>

      {terminal ? (
        <p className="text-sm text-muted-foreground">
          این معامله در وضعیت پایانی است و دیگر قابل ویرایش یا تغییر وضعیت نیست.
        </p>
      ) : null}

      {canUpdate && nextStatuses.length > 0 ? (
        <SectionCard
          title="تغییر وضعیت"
          description="قبل از توافق، مبلغ و طرفین؛ قبل از قرارداد، پیوست یا وضعیت امضا لازم است."
        >
          <div className="flex flex-wrap gap-2">
            {nextStatuses.map((st) => {
              const blockers = transitionBlockers(deal, st);
              const softBlocked =
                blockers.length > 0 && st !== DealStatus.CANCELLED;
              return (
                <Button
                  key={st}
                  size="sm"
                  variant={
                    st === DealStatus.CANCELLED ? "destructive" : "outline"
                  }
                  disabled={busy}
                  title={softBlocked ? blockers.join(" · ") : undefined}
                  onClick={() => onSelectTransition(st)}
                >
                  {busy ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : null}
                  {DEAL_STATUS_LABELS[st]}
                </Button>
              );
            })}
          </div>
        </SectionCard>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="طرفین معامله"
          actions={
            editable ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setEditOpen(true)}
              >
                تکمیل از ویرایش
              </Button>
            ) : null
          }
        >
          {deal.parties.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              طرفی ثبت نشده است. برای مذاکره فعال، طرف تقاضا و معمولاً مالک فایل
              لازم است.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {deal.parties.map((p, i) => (
                <li
                  key={`${p.customerId}-${p.role}-${i}`}
                  className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2"
                >
                  <div>
                    <p className="font-medium">
                      {customers[p.customerId]?.name ?? p.customerId}
                    </p>
                    <p className="text-muted-foreground">
                      {DEAL_PARTY_ROLE_LABELS[p.role]}
                      {p.isPrimary ? " · اصلی" : ""}
                    </p>
                  </div>
                  {customers[p.customerId] ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      nativeButton={false}
                      render={
                        <Link href={`/customers/${p.customerId}`} />
                      }
                    >
                      کارت مشتری
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="مالی و کمیسیون"
          actions={
            editable ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setEditOpen(true)}
              >
                <PencilIcon className="size-3.5" />
                ویرایش
              </Button>
            ) : null
          }
        >
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {isRent ? (
              <>
                <div>
                  <dt className="text-muted-foreground">رهن</dt>
                  <dd className="font-medium">
                    {deal.financials.mortgageAmount != null
                      ? formatCurrency(deal.financials.mortgageAmount)
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">اجاره</dt>
                  <dd className="font-medium">
                    {deal.financials.rentAmount != null
                      ? formatCurrency(deal.financials.rentAmount)
                      : "—"}
                  </dd>
                </div>
              </>
            ) : (
              <div>
                <dt className="text-muted-foreground">مبلغ توافقی</dt>
                <dd className="font-medium">
                  {deal.financials.agreedPrice != null
                    ? formatCurrency(deal.financials.agreedPrice)
                    : "—"}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-muted-foreground">کمیسیون کل</dt>
              <dd className="font-medium">
                {deal.commission.totalAmount != null
                  ? formatCurrency(deal.commission.totalAmount)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">تسویه کمیسیون</dt>
              <dd className="font-medium">
                {
                  COMMISSION_SETTLEMENT_LABELS[
                    deal.commission.settlementStatus
                  ]
                }
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">شرایط پرداخت</dt>
              <dd className="font-medium">
                {deal.financials.paymentTerms || "—"}
              </dd>
            </div>
          </dl>
        </SectionCard>

        <SectionCard
          title="قرارداد"
          actions={
            editable ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setEditOpen(true)}
              >
                <PencilIcon className="size-3.5" />
                ویرایش
              </Button>
            ) : null
          }
        >
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">وضعیت</dt>
              <dd>{DEAL_CONTRACT_STATUS_LABELS[deal.contract.status]}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">نوع</dt>
              <dd>
                {deal.contract.kind
                  ? DEAL_CONTRACT_KIND_LABELS[deal.contract.kind]
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">شماره</dt>
              <dd>{deal.contract.number || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">کد رهگیری</dt>
              <dd>{deal.contract.trackingCode || "—"}</dd>
            </div>
          </dl>
        </SectionCard>

        <SectionCard title="ارتباطات">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">ملک</span>
              {deal.propertyId ? (
                <Link
                  href={`/properties/${deal.propertyId}`}
                  className="font-medium hover:underline"
                >
                  مشاهده فایل
                </Link>
              ) : (
                <span>—</span>
              )}
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">لید</span>
              {deal.leadId ? (
                <span className="font-mono text-xs" title={deal.leadId}>
                  {deal.leadId.slice(0, 10)}…
                </span>
              ) : (
                <span>—</span>
              )}
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">ایجاد</span>
              <span>{formatJalali(deal.createdAt)}</span>
            </div>
            {deal.closedAt ? (
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">بسته شده</span>
                <span>{formatJalali(deal.closedAt)}</span>
              </div>
            ) : null}
            {deal.cancelReason ? (
              <div>
                <span className="text-muted-foreground">دلیل لغو: </span>
                {deal.cancelReason}
              </div>
            ) : null}
            {deal.notes ? (
              <div>
                <span className="text-muted-foreground">یادداشت: </span>
                {deal.notes}
              </div>
            ) : null}
          </dl>
        </SectionCard>
      </div>

      <SectionCard
        title="مدارک"
        actions={
          editable ? (
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={uploadType}
                onValueChange={(v) => {
                  if (v) setUploadType(v as DealDocumentType);
                }}
                items={Object.values(DealDocumentType).map((t) => ({
                  value: t,
                  label: DEAL_DOCUMENT_TYPE_LABELS[t],
                }))}
              >
                <SelectTrigger size="sm" className="w-[9.5rem]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(DealDocumentType).map((t) => (
                    <SelectItem key={t} value={t}>
                      {DEAL_DOCUMENT_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Label className="inline-flex cursor-pointer items-center gap-2 text-sm">
                <FileUpIcon className="size-4" />
                آپلود
                <Input
                  type="file"
                  className="hidden"
                  accept=".pdf,image/jpeg,image/jpg,image/png,image/webp"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    void onUpload(f);
                    e.target.value = "";
                  }}
                />
              </Label>
            </div>
          ) : null
        }
      >
        {deal.documents.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            مدرکی پیوست نشده است.
          </p>
        ) : (
          <ul className="space-y-2">
            {deal.documents.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2 text-sm"
              >
                <div>
                  <button
                    type="button"
                    className="font-medium hover:underline"
                    onClick={() => {
                      void openAuthenticatedMedia(doc.fileUrl).catch(() => {
                        toast.error("دریافت فایل ممکن نشد");
                      });
                    }}
                  >
                    {doc.fileName}
                  </button>
                  <p className="text-muted-foreground">
                    {DEAL_DOCUMENT_TYPE_LABELS[doc.type]} ·{" "}
                    {formatJalali(doc.uploadedAt)}
                  </p>
                </div>
                {editable ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void onDeleteDoc(doc.id)}
                  >
                    حذف
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {editable ? (
        <DealEditDialog
          deal={deal}
          open={editOpen}
          onOpenChange={setEditOpen}
          onSaved={setDeal}
        />
      ) : null}

      <DealCancelDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        reason={cancelReason}
        onReasonChange={setCancelReason}
        busy={busy}
        onConfirm={() =>
          void runTransition(DealStatus.CANCELLED, cancelReason.trim())
        }
      />

      <DealCloseConfirmDialog
        open={closeConfirmOpen}
        onCancel={() => setCloseConfirmOpen(false)}
        onConfirm={() => void runTransition(DealStatus.CLOSED)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => void onDeleteDeal()}
        title="حذف معامله؟"
        description="معامله به سطل زباله منتقل می‌شود و تا ۳۰ روز قابل بازیابی است."
        confirmText="حذف"
        cancelText="انصراف"
        variant="danger"
      />
    </div>
  );
}
