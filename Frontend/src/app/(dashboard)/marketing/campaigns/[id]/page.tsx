"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Layers,
  Megaphone,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import type { CampaignDetail, CampaignRecipient } from "@/types";
import { CampaignStatus, CampaignType, RecipientStatus } from "@/types";
import {
  CAMPAIGN_STATUS_COLORS,
  CAMPAIGN_STATUS_LABELS,
  DELIVERY_STATE_LABELS,
  RECIPIENT_STATUS_COLORS,
  RECIPIENT_STATUS_LABELS,
} from "@/constants";
import {
  cancelScheduledCampaign,
  downloadRecipientsCSV,
  getCampaignById,
  getCampaignRecipients,
  retryCampaign,
  syncDeliveryStatus,
} from "@/services/marketing-service";
import {
  PageHeader,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export default function CampaignDetailPage() {
  const params = useParams();
  const router = useRouter();
  const campaignId = params.id as string;

  const [detail, setDetail] = React.useState<CampaignDetail | null>(null);
  const [loading, setLoading] = React.useState(true);

  // Recipients table
  const [recipients, setRecipients] = React.useState<CampaignRecipient[]>([]);
  const [loadingRecipients, setLoadingRecipients] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [sortBy, setSortBy] = React.useState("customerName");
  const [sortOrder, setSortOrder] = React.useState<"asc" | "desc">("asc");
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalRecipientsCount, setTotalRecipientsCount] = React.useState(0);

  // Checkbox selections for retry
  const [selectedRecipientIds, setSelectedRecipientIds] = React.useState<Set<string>>(new Set());

  // Action states
  const [retrying, setRetrying] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const [showRetryConfirm, setShowRetryConfirm] = React.useState(false);

  // Load campaign summary
  const loadDetail = React.useCallback(async () => {
    try {
      const data = await getCampaignById(campaignId);
      setDetail(data);
    } catch (err) {
      toast.error("خطا در دریافت جزئیات کمپین");
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  // Load campaign recipients
  const loadRecipients = React.useCallback(async () => {
    setLoadingRecipients(true);
    try {
      const res = await getCampaignRecipients(campaignId, {
        page,
        limit: 50,
        search: search || undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        sortBy,
        sortOrder,
      });
      setRecipients(res.data);
      if (res.pagination) {
        setTotalPages(res.pagination.totalPages || 1);
        setTotalRecipientsCount(res.pagination.total || 0);
      }
    } catch (err) {
      toast.error("خطا در دریافت لیست مخاطبان");
    } finally {
      setLoadingRecipients(false);
    }
  }, [campaignId, page, search, statusFilter, sortBy, sortOrder]);

  React.useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      void loadRecipients();
    }, 300);
    return () => clearTimeout(timer);
  }, [loadRecipients]);

  // Selection handlers
  function handleToggleRow(id: string) {
    setSelectedRecipientIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleToggleSelectPage() {
    if (selectedRecipientIds.size === recipients.length && recipients.length > 0) {
      setSelectedRecipientIds(new Set());
    } else {
      setSelectedRecipientIds(new Set(recipients.map((r) => r.id)));
    }
  }

  // Retry action
  async function handleExecuteRetry() {
    setRetrying(true);
    try {
      const specificIds =
        selectedRecipientIds.size > 0 ? Array.from(selectedRecipientIds) : undefined;

      const res = await retryCampaign(campaignId, specificIds);
      toast.success(
        `ارسال مجدد با موفقیت انجام شد (${res.campaign.acceptedCount} از ${res.campaign.totalRecipients} پذیرفته شد)`,
      );
      setSelectedRecipientIds(new Set());
      setShowRetryConfirm(false);
      await Promise.all([loadDetail(), loadRecipients()]);
    } catch (err: any) {
      toast.error(err?.message || "خطا در ارسال مجدد");
    } finally {
      setRetrying(false);
    }
  }

  // Sync delivery status from SMS.ir pack report
  async function handleSyncDelivery() {
    setSyncing(true);
    try {
      await syncDeliveryStatus(campaignId);
      toast.success("وضعیت تحویل پیامک‌ها با موفقیت به‌روزرسانی شد");
      await Promise.all([loadDetail(), loadRecipients()]);
    } catch (err: any) {
      toast.error(err?.message || "خطا در به‌روزرسانی وضعیت تحویل");
    } finally {
      setSyncing(false);
    }
  }

  // Cancel scheduled campaign
  async function handleCancelScheduled() {
    if (!confirm("آیا از لغو این ارسال زمان‌بندی‌شده اطمینان دارید؟")) return;
    setCancelling(true);
    try {
      await cancelScheduledCampaign(campaignId);
      toast.success("کمپین زمان‌بندی‌شده با موفقیت لغو شد");
      await Promise.all([loadDetail(), loadRecipients()]);
    } catch (err: any) {
      toast.error(err?.message || "خطا در لغو کمپین");
    } finally {
      setCancelling(false);
    }
  }

  // CSV export
  async function handleExportCSV() {
    try {
      await downloadRecipientsCSV(campaignId);
      toast.success("گزارش اکسل/CSV دانلود شد");
    } catch (err) {
      toast.error("خطا در ایجاد گزارش اکسل");
    }
  }

  if (loading || !detail) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        در حال بارگذاری گزارش کمپین...
      </div>
    );
  }

  const { campaign, batches } = detail;
  const statusColor = CAMPAIGN_STATUS_COLORS[campaign.status] || "badge-neutral";
  const isScheduled = campaign.status === CampaignStatus.SCHEDULED;
  const hasRemaining = campaign.remainingCount > 0;

  return (
    <div className="w-full space-y-6">
      {/* Page Header */}
      <PageHeader
        title={campaign.title}
        description={`شماره خط: ${campaign.lineNumber} · تاریخ ثبت: ${new Date(campaign.createdAt).toLocaleDateString("fa-IR")} · ایجادکننده: ${campaign.createdByName || "سیستم"}`}
        breadcrumbs={[
          { label: "داشبورد", href: "/dashboard" },
          { label: "مارکتینگ", href: "/marketing" },
          { label: campaign.title },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {campaign.type === CampaignType.BULK ? "ارسال گروهی" : "نظیر به نظیر"}
            </Badge>
            <span
              className={cn(
                "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium",
                statusColor,
              )}
            >
              {CAMPAIGN_STATUS_LABELS[campaign.status] || campaign.status}
            </span>

            {hasRemaining && (
              <Button
                size="sm"
                onClick={() => setShowRetryConfirm(true)}
                className="flex items-center gap-1.5 text-xs"
              >
                <RotateCcw className="size-3.5" />
                {selectedRecipientIds.size > 0
                  ? `ارسال مجدد (${selectedRecipientIds.size} مخاطب)`
                  : `ارسال مجدد باقیمانده (${campaign.remainingCount})`}
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={handleSyncDelivery}
              disabled={syncing}
              className="flex items-center gap-1.5 text-xs"
            >
              <RefreshCw className={syncing ? "size-3.5 animate-spin" : "size-3.5"} />
              به‌روزرسانی تحویل
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 text-xs"
            >
              <FileSpreadsheet className="size-3.5" />
              خروجی اکسل
            </Button>

            {isScheduled && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleCancelScheduled}
                disabled={cancelling}
                className="flex items-center gap-1.5 text-xs"
              >
                <XCircle className="size-3.5" />
                لغو زمان‌بندی
              </Button>
            )}
          </div>
        }
      />

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="p-3.5 space-y-1">
          <span className="text-xs text-muted-foreground">کل مخاطبان</span>
          <p className="text-xl font-bold">{campaign.totalRecipients}</p>
        </Card>
        <Card className="p-3.5 space-y-1">
          <span className="text-xs text-muted-foreground">پذیرفته‌شده سامانه</span>
          <p className="text-xl font-bold text-success">{campaign.acceptedCount}</p>
        </Card>
        <Card className="p-3.5 space-y-1">
          <span className="text-xs text-muted-foreground">باقیمانده / ارسال‌نشده</span>
          <p className="text-xl font-bold text-warning">{campaign.remainingCount}</p>
        </Card>
        <Card className="p-3.5 space-y-1">
          <span className="text-xs text-muted-foreground">تحویل‌شده واقعی</span>
          <p className="text-xl font-bold text-info">{campaign.deliveredCount}</p>
        </Card>
        <Card className="p-3.5 space-y-1">
          <span className="text-xs text-muted-foreground">ناموفق / خطا</span>
          <p className="text-xl font-bold text-destructive">{campaign.failedCount}</p>
        </Card>
        <Card className="p-3.5 space-y-1">
          <span className="text-xs text-muted-foreground">هزینه کل (ریال)</span>
          <p className="text-lg font-bold font-mono">
            {campaign.totalCost.toLocaleString("fa-IR")}
          </p>
        </Card>
      </div>

      {/* Batches Overview if multiple batches */}
      {batches && batches.length > 1 && (
        <Card className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="size-4 text-primary" />
            <h3 className="font-semibold text-sm">بسته‌های ارسالی (دسته‌های حداکثر ۱۰۰ تایی)</h3>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
            {batches.map((b) => (
              <div
                key={b.id}
                className="rounded-lg border p-2.5 text-xs space-y-1 bg-muted/20"
              >
                <div className="flex justify-between items-center font-medium">
                  <span>بسته شماره {b.batchIndex + 1}</span>
                  <Badge
                    variant={b.status === "ACCEPTED" ? "default" : "destructive"}
                    className="text-[10px]"
                  >
                    {b.status === "ACCEPTED" ? "پذیرفته شد" : "خطا"}
                  </Badge>
                </div>
                <div className="text-muted-foreground flex justify-between font-mono text-[11px]">
                  <span>مخاطبان: {b.recipientCount}</span>
                  <span>شناسه: {b.packId || "—"}</span>
                </div>
                {b.error && (
                  <p className="text-[10px] text-destructive leading-tight line-clamp-1">
                    {b.error}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Recipients Table Card */}
      <Card className="p-4 space-y-4">
        {/* Table Filters & Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: "ALL", label: "همه مخاطبان" },
              { id: RecipientStatus.PENDING, label: "در انتظار" },
              { id: RecipientStatus.ACCEPTED, label: "پذیرفته‌شده" },
              { id: RecipientStatus.DELIVERED, label: "تحویل‌شده" },
              { id: RecipientStatus.UNDELIVERED, label: "تحویل‌نشده" },
              { id: RecipientStatus.FAILED, label: "ناموفق" },
              { id: RecipientStatus.CANCELLED, label: "لغوشده" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setStatusFilter(f.id);
                  setPage(1);
                }}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-colors text-xs font-medium",
                  statusFilter === f.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/70",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-64">
            <Input
              placeholder="جستجو نام یا شماره..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="text-xs md:h-8"
            />
          </div>
        </div>

        {/* Recipients Mobile Cards */}
        <div className="space-y-2.5 md:hidden">
          {loadingRecipients ? (
            <div className="rounded-lg border py-8 text-center text-xs text-muted-foreground">
              در حال دریافت مخاطبان...
            </div>
          ) : recipients.length === 0 ? (
            <div className="rounded-lg border py-8 text-center text-xs text-muted-foreground">
              هیچ مخاطبی مطابق این فیلتر یافت نشد.
            </div>
          ) : (
            recipients.map((r) => {
              const isChecked = selectedRecipientIds.has(r.id);
              const statusBadgeColor =
                RECIPIENT_STATUS_COLORS[r.status] || "badge-neutral";
              return (
                <div
                  key={r.id}
                  className={cn(
                    "space-y-2 rounded-lg border p-3 text-xs",
                    isChecked ? "border-primary/40 bg-primary/5" : "bg-card",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex min-w-0 flex-1 items-start gap-2.5">
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={() => handleToggleRow(r.id)}
                        className="mt-0.5"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate font-medium">{r.customerName}</p>
                        <p className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                          {r.mobile}
                        </p>
                      </div>
                    </label>
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[10px] font-medium",
                        statusBadgeColor,
                      )}
                    >
                      {RECIPIENT_STATUS_LABELS[r.status] || r.status}
                    </span>
                  </div>
                  <p className="line-clamp-3 leading-relaxed text-foreground/85">
                    {r.messageText}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                    <span>
                      مخابرات:{" "}
                      {r.deliveryStateName ||
                        (r.deliveryState ? DELIVERY_STATE_LABELS[r.deliveryState] : "—")}
                    </span>
                    <span className="font-mono">
                      {r.cost > 0 ? `${r.cost} ریال` : `${r.attempts} تلاش`}
                    </span>
                  </div>
                  {r.lastError ? (
                    <p className="text-[11px] text-destructive">{r.lastError}</p>
                  ) : null}
                </div>
              );
            })
          )}
        </div>

        {/* Table */}
        <div className="hidden overflow-x-auto rounded-lg border md:block">
          <table className="w-full text-right text-xs">
            <thead className="bg-muted/40 text-muted-foreground border-b">
              <tr>
                <th className="p-3 w-10 text-center">
                  <Checkbox
                    checked={
                      selectedRecipientIds.size === recipients.length &&
                      recipients.length > 0
                    }
                    onCheckedChange={handleToggleSelectPage}
                  />
                </th>
                <th className="p-3">نام مخاطب</th>
                <th className="p-3">شماره همراه</th>
                <th className="p-3">وضعیت داخلی</th>
                <th className="p-3">وضعیت مخابراتی</th>
                <th className="p-3 font-mono">شناسه پیامک</th>
                <th className="p-3">هزینه</th>
                <th className="p-3 min-w-[200px]">متن پیام</th>
                <th className="p-3">تلاش‌ها / خطا</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loadingRecipients ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-muted-foreground">
                    در حال دریافت مخاطبان...
                  </td>
                </tr>
              ) : recipients.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-muted-foreground">
                    هیچ مخاطبی مطابق این فیلتر یافت نشد.
                  </td>
                </tr>
              ) : (
                recipients.map((r) => {
                  const isChecked = selectedRecipientIds.has(r.id);
                  const statusBadgeColor =
                    RECIPIENT_STATUS_COLORS[r.status] || "badge-neutral";
                  return (
                    <tr
                      key={r.id}
                      className={cn(
                        "transition-colors",
                        isChecked ? "bg-primary/5" : "hover:bg-muted/30",
                      )}
                    >
                      <td className="p-3 text-center">
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={() => handleToggleRow(r.id)}
                        />
                      </td>
                      <td className="p-3 font-medium whitespace-nowrap">
                        {r.customerName}
                      </td>
                      <td className="p-3 font-mono whitespace-nowrap">{r.mobile}</td>
                      <td className="p-3 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium",
                            statusBadgeColor,
                          )}
                        >
                          {RECIPIENT_STATUS_LABELS[r.status] || r.status}
                        </span>
                      </td>
                      <td className="p-3 whitespace-nowrap text-muted-foreground">
                        {r.deliveryStateName || (r.deliveryState ? DELIVERY_STATE_LABELS[r.deliveryState] : "—")}
                      </td>
                      <td className="p-3 font-mono text-muted-foreground">
                        {r.messageId ? r.messageId : "—"}
                      </td>
                      <td className="p-3 font-mono whitespace-nowrap">
                        {r.cost > 0 ? `${r.cost} ریال` : "—"}
                      </td>
                      <td className="p-3">
                        <p className="line-clamp-2 max-w-xs text-foreground/85 leading-relaxed">
                          {r.messageText}
                        </p>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {r.lastError ? (
                          <span
                            className="text-[10px] text-destructive line-clamp-1"
                            title={r.lastError}
                          >
                            {r.lastError}
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">
                            {r.attempts} تلاش
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
            <span>
              نمایش {(page - 1) * 50 + 1} تا {Math.min(page * 50, totalRecipientsCount)} از{" "}
              {totalRecipientsCount} مخاطب
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="md:h-7 text-xs"
              >
                قبلی
              </Button>
              <span className="px-2 font-mono">
                {page} از {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="md:h-7 text-xs"
              >
                بعدی
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Retry Confirmation Modal */}
      <ResponsiveDialog open={showRetryConfirm} onOpenChange={setShowRetryConfirm}>
        <ResponsiveDialogContent className="sm:max-w-md">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="flex items-center gap-2 text-base font-semibold">
              <RotateCcw className="size-5 text-primary" />
              تأیید ارسال مجدد پیامک‌ها
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription className="text-xs leading-relaxed">
              سیستم به صورت خودکار تنها مخاطبانی را که در ارسال‌های قبلی ناموفق بوده‌اند یا پیامک آن‌ها پذیرفته نشده است ارسال می‌کند. پیام‌هایی که قبلاً توسط سرویس پذیرفته شده‌اند مجدداً تکرار نخواهند شد.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <div className="rounded-lg bg-muted/40 p-3 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-muted-foreground">مخاطبان هدف ارسال مجدد:</span>
              <span className="font-semibold text-primary">
                {selectedRecipientIds.size > 0
                  ? `${selectedRecipientIds.size} مخاطب انتخاب‌شده`
                  : `همه ${campaign.remainingCount} مخاطب باقیمانده/ناموفق`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">خط ارسال:</span>
              <span className="font-mono">{campaign.lineNumber}</span>
            </div>
          </div>

          <ResponsiveDialogFooter className="gap-2 sm:justify-start">
            <Button
              type="button"
              onClick={handleExecuteRetry}
              disabled={retrying}
              className="text-xs"
            >
              {retrying ? "در حال ارسال مجدد..." : "تأیید و ارسال مجدد"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowRetryConfirm(false)}
              disabled={retrying}
              className="text-xs"
            >
              انصراف
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}
