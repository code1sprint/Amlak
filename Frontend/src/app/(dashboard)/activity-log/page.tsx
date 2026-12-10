"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangleIcon,
  DownloadIcon,
  EyeIcon,
  RefreshCcwIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  EmptyState,
  PageHeader,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { DataTable } from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { USER_ROLE_LABELS } from "@/constants";
import { formatJalali } from "@/lib/jalali";
import {
  downloadBlob,
  exportActivityLogs,
  getActivityLogMeta,
  listActivityLogs,
  type ActivityLogItem,
  type ActivityLogMetaResponse,
} from "@/services/activity-log-service";
import { UserRole } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/utils/format";
import { resolveMediaUrl } from "@/utils/media";

const MODULE_LABELS: Record<string, string> = {
  LEADS: "لید / قیف",
  DEALS: "معاملات",
  PROPERTIES: "املاک",
  CUSTOMERS: "مشتریان",
  FOLLOW_UPS: "پیگیری‌ها",
  SETTINGS: "تنظیمات",
  ACTIVITY_LOG: "لاگ فعالیت‌ها",
  AUTH: "احراز هویت",
};

const ACTION_LABELS: Record<string, string> = {
  CREATE: "ایجاد",
  READ: "مشاهده",
  UPDATE: "ویرایش",
  DELETE: "حذف",
  STATUS_CHANGE: "تغییر وضعیت",
  ASSIGN: "تخصیص",
  UNASSIGN: "حذف تخصیص",
  COMPLETE: "تکمیل",
  SEND_SMS: "ارسال پیامک",
  EXPORT: "خروجی اکسل",
  LOGIN: "ورود",
  LOGOUT: "خروج",
};

const ENTITY_TYPE_LABELS: Record<string, string> = {
  lead: "لید",
  deal: "معامله",
  property: "ملک",
  customer: "مشتری",
  activity: "پیگیری",
  agency: "آژانس",
  landing: "صفحه فرود",
  security_policy: "سیاست امنیتی",
  sms_settings: "تنظیمات پیامک",
  activity_log: "لاگ فعالیت",
};

const FIELD_LABELS: Record<string, string> = {
  name: "نام",
  phone: "تلفن",
  mobile: "موبایل",
  email: "ایمیل",
  nationalCode: "کد ملی",
  roles: "نقش‌ها",
  notes: "یادداشت",
  assignedConsultantId: "مشاور مسئول",
  consultantId: "مشاور",
  tags: "برچسب‌ها",
  isActive: "فعال",
  status: "وضعیت",
  stage: "مرحله",
  intent: "هدف",
  source: "منبع",
  title: "عنوان",
  code: "کد",
  type: "نوع",
  propertyType: "نوع ملک",
  dealType: "نوع معامله",
  city: "شهر",
  district: "محله",
  price: "قیمت",
  ownerCustomerId: "مالک",
  customerId: "مشتری",
  leadId: "لید",
  propertyId: "ملک",
  dealId: "معامله",
  primaryConsultantId: "مشاور اصلی",
  collaboratorIds: "همکاران",
  cancelReason: "دلیل لغو",
  scheduledAt: "زمان‌بندی",
  outcome: "نتیجه",
  requireSuperAdmin: "نیاز به مدیر ارشد",
  primaryColor: "رنگ اصلی",
  passwordMinLength: "حداقل طول رمز",
  passwordRequireNumber: "الزام عدد در رمز",
  passwordRequireLetter: "الزام حرف در رمز",
  passwordRequireSpecial: "الزام کاراکتر خاص",
  sessionIdleTimeoutMinutes: "مهلت بیکاری نشست",
  sessionMaxAgeMinutes: "حداکثر عمر نشست",
  maxConcurrentSessions: "حداکثر نشست همزمان",
  enabled: "فعال بودن",
  templateId: "شناسه قالب",
  staffTemplateId: "شناسه قالب کارکنان",
  lineNumber: "شماره خط",
  senderName: "نام فرستنده",
  reminderOffsetMin: "فاصله یادآوری (دقیقه)",
  allowedIp: "آی‌پی مجاز",
  apiKeyConfigured: "کلید پیامک تنظیم شده",
};

const METHOD_LABELS: Record<string, string> = {
  GET: "دریافت",
  POST: "ایجاد",
  PUT: "به‌روزرسانی",
  PATCH: "به‌روزرسانی جزئی",
  DELETE: "حذف",
};

const DESCRIPTION_LABELS: Record<string, string> = {
  "Customer created": "مشتری ایجاد شد",
  "Customer viewed": "مشتری مشاهده شد",
  "Customer information updated": "اطلاعات مشتری به‌روزرسانی شد",
  "Customer unassigned": "تخصیص مشتری برداشته شد",
  "Customer assignment changed": "تخصیص مشتری تغییر کرد",
  "Customer status updated": "وضعیت مشتری به‌روزرسانی شد",
  "Customer deleted": "مشتری حذف شد",
  "Lead created": "لید ایجاد شد",
  "Lead viewed": "لید مشاهده شد",
  "Lead updated": "لید به‌روزرسانی شد",
  "Lead funnel stage changed": "مرحله قیف لید تغییر کرد",
  "Lead assignment changed": "تخصیص لید تغییر کرد",
  "Deal created": "معامله ایجاد شد",
  "Deal viewed": "معامله مشاهده شد",
  "Deal updated": "معامله به‌روزرسانی شد",
  "Deal status changed": "وضعیت معامله تغییر کرد",
  "Deal assignment changed": "تخصیص معامله تغییر کرد",
  "Deal status transitioned": "وضعیت معامله انتقال یافت",
  "Deal deleted": "معامله حذف شد",
  "Property created": "ملک ایجاد شد",
  "Property viewed": "ملک مشاهده شد",
  "Property updated": "ملک به‌روزرسانی شد",
  "Property status changed": "وضعیت ملک تغییر کرد",
  "Property assignment changed": "تخصیص ملک تغییر کرد",
  "Property deleted": "ملک حذف شد",
  "Follow-up created": "پیگیری ایجاد شد",
  "Follow-up viewed": "پیگیری مشاهده شد",
  "Follow-up updated": "پیگیری به‌روزرسانی شد",
  "Follow-up completed": "پیگیری تکمیل شد",
  "Follow-up status changed": "وضعیت پیگیری تغییر کرد",
  "Follow-up deleted": "پیگیری حذف شد",
  "Agency settings updated": "تنظیمات آژانس به‌روزرسانی شد",
  "Landing page settings updated": "تنظیمات صفحه فرود به‌روزرسانی شد",
  "Security policy updated": "سیاست امنیتی به‌روزرسانی شد",
  "SMS panel settings updated": "تنظیمات پنل پیامک به‌روزرسانی شد",
  "Appointment SMS scheduled": "پیامک قرار ملاقات زمان‌بندی شد",
  "User logged in": "کاربر وارد شد",
  "User logged out": "کاربر خارج شد",
};

function roleLabel(role: string) {
  return USER_ROLE_LABELS[role as UserRole] ?? role;
}

function moduleLabel(module: string) {
  return MODULE_LABELS[module] ?? module;
}

function actionLabel(action: string) {
  return ACTION_LABELS[action] ?? action;
}

function entityTypeLabel(entityType: string) {
  if (!entityType) return "—";
  return ENTITY_TYPE_LABELS[entityType] ?? entityType;
}

function fieldLabel(field: string) {
  return FIELD_LABELS[field] ?? field;
}

function methodLabel(method: string) {
  if (!method) return "—";
  return METHOD_LABELS[method] ?? method;
}

function descriptionLabel(description: string) {
  if (!description) return "—";
  if (DESCRIPTION_LABELS[description]) return DESCRIPTION_LABELS[description];
  const exportMatch = /^Exported (\d+) activity logs to Excel$/.exec(description);
  if (exportMatch) {
    return `خروجی اکسل ${Number(exportMatch[1]).toLocaleString("fa-IR")} رکورد لاگ فعالیت`;
  }
  return description;
}

function formatValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "بله" : "خیر";
  if (typeof v === "object") {
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }
  return String(v);
}

function startOfLocalDayISO(d: Date): string {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.toISOString();
}

function endOfLocalDayISO(d: Date): string {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x.toISOString();
}

export default function ActivityLogPage() {
  const [meta, setMeta] = React.useState<ActivityLogMetaResponse | null>(null);
  const [items, setItems] = React.useState<ActivityLogItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(20);
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<ActivityLogItem | null>(null);

  const [search, setSearch] = React.useState("");
  const [module, setModule] = React.useState<string>("all");
  const [action, setAction] = React.useState<string>("all");
  const [userRole, setUserRole] = React.useState<string>("all");
  const [entityType, setEntityType] = React.useState("");
  const [fromDate, setFromDate] = React.useState<Date | undefined>();
  const [toDate, setToDate] = React.useState<Date | undefined>();

  const filterParams = React.useMemo(
    () => ({
      search: search.trim() || undefined,
      module: module === "all" ? undefined : module,
      action: action === "all" ? undefined : action,
      userRole: userRole === "all" ? undefined : userRole,
      entityType: entityType.trim() || undefined,
      from: fromDate ? startOfLocalDayISO(fromDate) : undefined,
      to: toDate ? endOfLocalDayISO(toDate) : undefined,
    }),
    [search, module, action, userRole, entityType, fromDate, toDate],
  );

  const loadMeta = React.useCallback(async () => {
    try {
      const res = await getActivityLogMeta();
      setMeta(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "بارگذاری آمار ناموفق بود");
    }
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listActivityLogs({
        ...filterParams,
        page: page + 1,
        limit: pageSize,
      });
      setItems(res.data ?? []);
      setTotal(res.total ?? 0);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "بارگذاری لاگ‌ها ناموفق بود";
      setError(msg);
      setItems([]);
      setTotal(0);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [filterParams, page, pageSize]);

  React.useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleExport() {
    setExporting(true);
    try {
      const { blob, filename } = await exportActivityLogs(filterParams);
      downloadBlob(blob, filename);
      toast.success("فایل اکسل دانلود شد");
      void loadMeta();
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خروجی اکسل ناموفق بود");
    } finally {
      setExporting(false);
    }
  }

  const columns = React.useMemo<ColumnDef<ActivityLogItem>[]>(
    () => [
      {
        id: "timestamp",
        header: "تاریخ و زمان",
        cell: ({ row }) => (
          <div className="whitespace-nowrap text-sm">
            <div>{formatJalali(row.original.timestamp, "yyyy/MM/dd")}</div>
            <div className="text-muted-foreground">
              {formatJalali(row.original.timestamp, "HH:mm:ss")}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "userName",
        header: "کاربر",
        cell: ({ row }) => {
          const item = row.original;
          const avatarUrl = resolveMediaUrl(item.userAvatar);
          return (
            <div className="flex items-center gap-2.5">
              <Avatar className="size-8 shrink-0">
                {avatarUrl ? (
                  <AvatarImage src={avatarUrl} alt={item.userName || "کاربر"} />
                ) : null}
                <AvatarFallback className="text-[10px]">
                  {getInitials(item.userName || "?")}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="truncate font-medium">{item.userName || "—"}</div>
                <div className="text-muted-foreground truncate text-xs">
                  {roleLabel(item.userRole)}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "module",
        header: "ماژول",
        cell: ({ row }) => moduleLabel(row.original.module),
      },
      {
        accessorKey: "action",
        header: "عملیات",
        cell: ({ row }) => (
          <Badge variant="secondary">
            {actionLabel(row.original.action)}
          </Badge>
        ),
      },
      {
        accessorKey: "description",
        header: "توضیح",
        cell: ({ row }) => (
          <span className="line-clamp-2 max-w-[28rem] text-sm">
            {descriptionLabel(row.original.description)}
          </span>
        ),
      },
    ],
    [],
  );

  const [filtersOpen, setFiltersOpen] = React.useState(false);

  const stats = meta?.stats;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <PageHeader
        title="لاگ فعالیت‌ها"
        description="سابقه عملیات کاربران در سیستم — نگهداری خودکار ۳۱ روز"
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCcwIcon className="size-4" />
              بروزرسانی
            </Button>
            <Button
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => void handleExport()}
              disabled={exporting}
            >
              <DownloadIcon className="size-4" />
              {exporting ? "در حال آماده‌سازی…" : "خروجی اکسل"}
            </Button>
          </div>
        }
      />

      {stats ? (
        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          <div className="rounded-lg border p-3 sm:p-4">
            <div className="text-muted-foreground text-xs">کل لاگ‌های نگهداری‌شده</div>
            <div className="mt-1 text-xl font-semibold sm:text-2xl">
              {stats.total.toLocaleString("fa-IR")}
            </div>
          </div>
          <div className="rounded-lg border p-3 sm:p-4">
            <div className="text-muted-foreground text-xs">قدیمی‌ترین لاگ</div>
            <div className="mt-1 text-xs font-medium sm:text-sm">
              {stats.oldestTimestamp
                ? formatJalali(stats.oldestTimestamp, "yyyy/MM/dd HH:mm:ss")
                : "—"}
            </div>
          </div>
          <div className="rounded-lg border p-3 sm:p-4">
            <div className="text-muted-foreground text-xs">نزدیک به انقضا</div>
            <div className="mt-1 text-xl font-semibold sm:text-2xl">
              {stats.approachingExpiration.toLocaleString("fa-IR")}
            </div>
          </div>
          <div className="rounded-lg border p-3 sm:p-4">
            <div className="text-muted-foreground text-xs">مدت نگهداری</div>
            <div className="mt-1 text-xl font-semibold sm:text-2xl">
              {stats.retentionDays.toLocaleString("fa-IR")} روز
            </div>
          </div>
        </div>
      ) : null}

      {stats?.showWarning ? (
        <div className="border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100 flex gap-3 rounded-lg border p-3 text-sm sm:p-4">
          <AlertTriangleIcon className="mt-0.5 size-5 shrink-0" />
          <div className="min-w-0">
            <p className="font-medium">
              برخی از لاگ‌های فعالیت طی حدود{" "}
              {(stats.daysUntilDeletion ?? stats.warningDays).toLocaleString("fa-IR")} روز
              آینده به‌صورت خودکار حذف می‌شوند.
            </p>
            <p className="mt-1 opacity-90">
              اگر به نگهداری آن‌ها نیاز دارید، همین حالا خروجی اکسل بگیرید.
              {stats.estimatedDeletionAt
                ? ` تاریخ تقریبی حذف قدیمی‌ترین لاگ: ${formatJalali(stats.estimatedDeletionAt, "yyyy/MM/dd")}.`
                : null}
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-between md:hidden">
        <Button
          type="button"
          variant={filtersOpen ? "default" : "outline"}
          size="sm"
          onClick={() => setFiltersOpen((v) => !v)}
          className="w-full"
        >
          <SlidersHorizontalIcon className="size-4" />
          {filtersOpen ? "بستن فیلترها" : "فیلتر لاگ فعالیت‌ها"}
        </Button>
      </div>

      <div
        className={`grid-cols-2 gap-3 rounded-lg border p-3 sm:p-4 md:grid md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 ${
          filtersOpen ? "grid" : "hidden"
        }`}
      >
        <div className="col-span-2 space-y-1.5 md:col-span-3 xl:col-span-2 2xl:col-span-2">
          <Label>جستجو</Label>
          <Input
            value={search}
            onChange={(e) => {
              setPage(0);
              setSearch(e.target.value);
            }}
            placeholder="نام کاربر، توضیح، شناسه…"
            className="w-full"
          />
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label>ماژول</Label>
          <Select
            value={module}
            onValueChange={(v) => {
              setPage(0);
              setModule(v ?? "all");
            }}
            items={[
              { value: "all", label: "همه" },
              ...(meta?.modules ?? Object.keys(MODULE_LABELS)).map((m) => ({
                value: m,
                label: MODULE_LABELS[m] ?? m,
              })),
            ]}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="همه" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه</SelectItem>
              {(meta?.modules ?? Object.keys(MODULE_LABELS)).map((m) => (
                <SelectItem key={m} value={m}>
                  {MODULE_LABELS[m] ?? m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label>عملیات</Label>
          <Select
            value={action}
            onValueChange={(v) => {
              setPage(0);
              setAction(v ?? "all");
            }}
            items={[
              { value: "all", label: "همه" },
              ...(meta?.actions ?? Object.keys(ACTION_LABELS)).map((a) => ({
                value: a,
                label: ACTION_LABELS[a] ?? a,
              })),
            ]}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="همه" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه</SelectItem>
              {(meta?.actions ?? Object.keys(ACTION_LABELS)).map((a) => (
                <SelectItem key={a} value={a}>
                  {ACTION_LABELS[a] ?? a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label>نقش</Label>
          <Select
            value={userRole}
            onValueChange={(v) => {
              setPage(0);
              setUserRole(v ?? "all");
            }}
            items={[
              { value: "all", label: "همه" },
              ...Object.values(UserRole).map((r) => ({
                value: r,
                label: roleLabel(r),
              })),
            ]}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="همه" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه</SelectItem>
              {Object.values(UserRole).map((r) => (
                <SelectItem key={r} value={r}>
                  {roleLabel(r)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label>نوع موجودیت</Label>
          <Select
            value={entityType || "all"}
            onValueChange={(v) => {
              setPage(0);
              setEntityType(!v || v === "all" ? "" : v);
            }}
            items={[
              { value: "all", label: "همه" },
              ...Object.entries(ENTITY_TYPE_LABELS).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="همه" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه</SelectItem>
              {Object.entries(ENTITY_TYPE_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label>از تاریخ</Label>
          <DatePicker
            value={fromDate}
            onChange={(d) => {
              setPage(0);
              setFromDate(d);
            }}
            className="w-full"
          />
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label>تا تاریخ</Label>
          <DatePicker
            value={toDate}
            onChange={(d) => {
              setPage(0);
              setToDate(d);
            }}
            className="w-full"
          />
        </div>
      </div>

      {error && !loading ? (
        <EmptyState
          title="خطا در بارگذاری"
          description={error}
          action={
            <Button variant="outline" onClick={() => void load()}>
              تلاش مجدد
            </Button>
          }
        />
      ) : (
        <div className="min-w-0">
          <DataTable
            columns={columns}
            data={items}
            loading={loading}
            onRowClick={(row) => setSelected(row)}
            renderMobileCard={(item) => {
              const avatarUrl = resolveMediaUrl(item.userAvatar);
              return (
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <Avatar className="size-9 shrink-0">
                        {avatarUrl ? (
                          <AvatarImage src={avatarUrl} alt={item.userName || "کاربر"} />
                        ) : null}
                        <AvatarFallback className="text-[11px]">
                          {getInitials(item.userName || "?")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {item.userName || "—"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {roleLabel(item.userRole)} · {moduleLabel(item.module)}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="shrink-0">
                      {actionLabel(item.action)}
                    </Badge>
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-foreground/85">
                    {descriptionLabel(item.description)}
                  </p>
                  <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2 text-xs text-muted-foreground">
                    <span>
                      {formatJalali(item.timestamp, "yyyy/MM/dd · HH:mm")}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelected(item);
                      }}
                    >
                      <EyeIcon className="size-3.5" />
                      جزئیات
                    </Button>
                  </div>
                </div>
              );
            }}
            pagination={{
              pageIndex: page,
              pageSize,
              total,
              pageCount,
            }}
            onPaginationChange={(nextPage, nextSize) => {
              setPage(nextPage);
              setPageSize(nextSize);
            }}
            emptyStateProps={{
              title: "لاگی یافت نشد",
              description: "با فیلترهای فعلی هیچ فعالیتی در بازه نگهداری وجود ندارد.",
            }}
            className="md:min-w-[36rem]"
          />
        </div>
      )}

      <ResponsiveDialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <ResponsiveDialogContent className="max-h-[min(76vh,calc(100dvh-7.5rem))] w-full sm:w-[calc(100%-1.5rem)] overflow-y-auto sm:max-w-xl">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>جزئیات فعالیت</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          {selected ? (
            <div className="space-y-4 text-sm">
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2 flex items-center gap-3">
                  <Avatar className="size-10 shrink-0">
                    {resolveMediaUrl(selected.userAvatar) ? (
                      <AvatarImage
                        src={resolveMediaUrl(selected.userAvatar)!}
                        alt={selected.userName || "کاربر"}
                      />
                    ) : null}
                    <AvatarFallback>
                      {getInitials(selected.userName || "?")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="font-medium">{selected.userName || "—"}</div>
                    <div className="text-muted-foreground text-xs">
                      {roleLabel(selected.userRole)}
                    </div>
                  </div>
                </div>
                <div>
                  <dt className="text-muted-foreground">تاریخ</dt>
                  <dd>{formatJalali(selected.timestamp, "yyyy/MM/dd")}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">زمان</dt>
                  <dd>{formatJalali(selected.timestamp, "HH:mm:ss")}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">ماژول</dt>
                  <dd>{moduleLabel(selected.module)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">عملیات</dt>
                  <dd>{actionLabel(selected.action)}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">آدرس صفحه</dt>
                  <dd className="font-mono text-xs dir-ltr text-start break-all">
                    {selected.route || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">روش درخواست</dt>
                  <dd>{methodLabel(selected.method)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">نوع موجودیت</dt>
                  <dd>{entityTypeLabel(selected.entityType)}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">شناسه موجودیت</dt>
                  <dd className="font-mono text-xs break-all dir-ltr text-start">
                    {selected.entityId || "—"}
                  </dd>
                </div>
              </dl>
              <div>
                <div className="text-muted-foreground mb-1">توضیح</div>
                <p>{descriptionLabel(selected.description)}</p>
              </div>
              {selected.changes && selected.changes.length > 0 ? (
                <div className="space-y-2">
                  <div className="font-medium">تغییر فیلدها</div>
                  {selected.changes.map((ch) => (
                    <div key={ch.field} className="rounded-md border p-3">
                      <div className="mb-2 font-medium">{fieldLabel(ch.field)}</div>
                      {selected.action === "CREATE" ? (
                        <div>
                          <div className="text-muted-foreground text-xs">مقدار</div>
                          <div className="break-all">{formatValue(ch.newValue)}</div>
                        </div>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div>
                            <div className="text-muted-foreground text-xs">قبل</div>
                            <div className="break-all">{formatValue(ch.oldValue)}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground text-xs">بعد</div>
                            <div className="break-all">{formatValue(ch.newValue)}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}
