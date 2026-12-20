"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Clock,
  Megaphone,
  RefreshCw,
  Search,
  Send,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import type { CampaignSendSummary, Customer } from "@/types";
import { CustomerRole } from "@/types";
import { CUSTOMER_ROLE_LABELS } from "@/constants";
import { getCustomers } from "@/services/customer-service";
import {
  type ApprovedSMSTemplate,
  type DailyStatusItem,
  type LocalSMSTemplate,
  getApprovedSMSTemplates,
  getDailyRecipientStatus,
  sendBulkCampaign,
  sendLikeToLikeCampaign,
} from "@/services/marketing-service";
import { LocalTemplatesSection } from "@/modules/marketing/local-templates-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { SelectField, type SelectOption } from "@/components/ui/select-field";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { cn } from "@/lib/utils";
import { DateTimePicker } from "@/components/ui/date-picker";
import { formatJalali } from "@/lib/jalali";

const MAX_CAMPAIGN_TITLE_LEN = 100;
const MAX_PARAM_VALUE_LEN = 25;

function normalizeIranMobileClient(raw?: string): string {
  const digits = (raw || "").replace(/[^\d]/g, "");
  if (/^09[0-9]{9}$/.test(digits)) return digits;
  if (/^9[0-9]{9}$/.test(digits)) return "0" + digits;
  if (/^989[0-9]{9}$/.test(digits)) return "0" + digits.slice(2);
  if (/^00989[0-9]{9}$/.test(digits)) return "0" + digits.slice(4);
  return "";
}

interface BulkSendTabProps {
  onSuccess?: () => void;
}

export function BulkSendTab({ onSuccess }: BulkSendTabProps) {
  const router = useRouter();

  // State: Mode switcher (Mode A: sms.ir templates | Mode B: local templates)
  const [sendMode, setSendMode] = React.useState<"sms_ir" | "local">("sms_ir");
  const [selectedLocalTemplate, setSelectedLocalTemplate] =
    React.useState<LocalSMSTemplate | null>(null);

  // State: Customers selection & daily duplicate status
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [loadingCustomers, setLoadingCustomers] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<string>("ALL");
  const [dailyStatusFilter, setDailyStatusFilter] = React.useState<
    "ALL" | "NOT_SENT" | "SENT_TODAY"
  >("ALL");
  const [dailyStatuses, setDailyStatuses] = React.useState<
    Record<string, DailyStatusItem>
  >({});
  const [selectedCustomerIds, setSelectedCustomerIds] = React.useState<
    Set<string>
  >(new Set());
  const initialPreselectDoneRef = React.useRef(false);

  // State: Approved sms.ir Templates & Parameters
  const [templates, setTemplates] = React.useState<ApprovedSMSTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = React.useState(true);
  const [templatesError, setTemplatesError] = React.useState<string | null>(
    null,
  );
  const [selectedTemplateId, setSelectedTemplateId] =
    React.useState<string>("");
  const [paramValues, setParamValues] = React.useState<Record<string, string>>(
    {},
  );
  const [autoFillCustomerName, setAutoFillCustomerName] = React.useState<
    Record<string, boolean>
  >({});

  // State: Campaign metadata
  const [campaignTitle, setCampaignTitle] = React.useState("");
  const [titleError, setTitleError] = React.useState<string | null>(null);

  // State: Scheduling (server-side)
  const [isScheduled, setIsScheduled] = React.useState(false);
  const [scheduledAt, setScheduledAt] = React.useState<Date | undefined>(() => {
    return new Date(Date.now() + 10 * 60 * 1000);
  });

  // State: Confirmation Modal, Summary Modal & Progress
  const [showConfirmModal, setShowConfirmModal] = React.useState(false);
  const [sendSummaryModal, setSendSummaryModal] = React.useState<{
    campaignId: string;
    summary: CampaignSendSummary;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const loadTemplates = React.useCallback(async (refresh = false) => {
    setLoadingTemplates(true);
    setTemplatesError(null);
    try {
      const tplList = await getApprovedSMSTemplates(refresh);
      setTemplates(tplList ?? []);
      if (refresh) {
        toast.success("لیست قالب‌های تاییدشده sms.ir به‌روزرسانی شد");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "خطا در دریافت قالب‌های تاییدشده sms.ir";
      setTemplatesError(msg);
      if (refresh) {
        toast.error(msg);
      }
    } finally {
      setLoadingTemplates(false);
    }
  }, []);

  // Fetch approved sms.ir templates on mount
  React.useEffect(() => {
    let active = true;
    async function init() {
      try {
        const tplList = await getApprovedSMSTemplates(false);
        if (active) {
          setTemplates(tplList ?? []);
        }
      } catch (err: unknown) {
        if (active) {
          setTemplatesError(
            err instanceof Error
              ? err.message
              : "خطا در دریافت قالب‌های تاییدشده sms.ir",
          );
        }
      } finally {
        if (active) {
          setLoadingTemplates(false);
        }
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const refreshDailyStatuses = React.useCallback(
    async (customerList: Customer[]) => {
      const mobiles = customerList
        .map((c) => normalizeIranMobileClient(c.mobile))
        .filter(Boolean);
      if (mobiles.length === 0) {
        setDailyStatuses({});
        return;
      }
      try {
        const res = await getDailyRecipientStatus(mobiles);
        const statuses = res.statuses ?? {};
        setDailyStatuses(statuses);

        // Pre-select only "not sent" valid contacts on initial load, and deselect any sent-today contacts
        setSelectedCustomerIds((prev) => {
          if (!initialPreselectDoneRef.current) {
            initialPreselectDoneRef.current = true;
            const initial = new Set<string>();
            for (const c of customerList) {
              const norm = normalizeIranMobileClient(c.mobile);
              if (norm && !statuses[norm]?.sentToday && !c.marketingOptOut) {
                initial.add(c.id);
              }
            }
            return initial;
          }
          const next = new Set(prev);
          for (const c of customerList) {
            const norm = normalizeIranMobileClient(c.mobile);
            if (norm && statuses[norm]?.sentToday) {
              next.delete(c.id);
            }
          }
          return next;
        });
      } catch (err) {
        console.error("Error loading daily recipient status:", err);
      }
    },
    [],
  );

  // Fetch customers
  React.useEffect(() => {
    async function loadCustomers() {
      setLoadingCustomers(true);
      try {
        const res = await getCustomers({
          limit: 1000,
          search: searchTerm || undefined,
        });
        setCustomers(res.data);
        void refreshDailyStatuses(res.data);
      } catch (err) {
        console.error("Error loading customers:", err);
        toast.error("خطا در بارگذاری لیست مشتریان");
      } finally {
        setLoadingCustomers(false);
      }
    }
    const timer = setTimeout(() => {
      void loadCustomers();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, refreshDailyStatuses]);

  // Filtered customers
  const roleOptions: SelectOption[] = React.useMemo(
    () => [
      { value: "ALL", label: "همه نقش‌ها" },
      ...Object.values(CustomerRole).map((r) => ({
        value: r,
        label: CUSTOMER_ROLE_LABELS[r],
      })),
    ],
    [],
  );

  const templateOptions: SelectOption[] = React.useMemo(
    () =>
      templates.map((tpl) => {
        const preview = tpl.text.replace(/\s+/g, " ").trim();
        const shortPreview =
          preview.length > 48 ? `${preview.slice(0, 48)}...` : preview;
        return {
          value: String(tpl.id),
          label: `${tpl.title} — ${shortPreview}`,
        };
      }),
    [templates],
  );

  const selectedTemplate = React.useMemo(
    () => templates.find((t) => String(t.id) === selectedTemplateId) ?? null,
    [templates, selectedTemplateId],
  );

  const isCustomerSentToday = React.useCallback(
    (c: Customer) => {
      const norm = normalizeIranMobileClient(c.mobile);
      return Boolean(norm && dailyStatuses[norm]?.sentToday);
    },
    [dailyStatuses],
  );

  const { sentTodayCount, notSentTodayCount } = React.useMemo(() => {
    let sent = 0;
    let notSent = 0;
    for (const c of customers) {
      if (roleFilter !== "ALL" && (!c.roles || !c.roles.includes(roleFilter as CustomerRole))) {
        continue;
      }
      if (isCustomerSentToday(c)) {
        sent++;
      } else {
        notSent++;
      }
    }
    return { sentTodayCount: sent, notSentTodayCount: notSent };
  }, [customers, roleFilter, isCustomerSentToday]);

  const filteredCustomers = React.useMemo(() => {
    return customers.filter((c) => {
      if (roleFilter !== "ALL") {
        if (!c.roles || !c.roles.includes(roleFilter as CustomerRole)) {
          return false;
        }
      }
      if (dailyStatusFilter === "SENT_TODAY" && !isCustomerSentToday(c)) {
        return false;
      }
      if (dailyStatusFilter === "NOT_SENT" && isCustomerSentToday(c)) {
        return false;
      }
      return true;
    });
  }, [customers, roleFilter, dailyStatusFilter, isCustomerSentToday]);

  // Selection metrics
  const selectedCustomers = React.useMemo(() => {
    return customers.filter((c) => selectedCustomerIds.has(c.id));
  }, [customers, selectedCustomerIds]);

  const { validCount, invalidCount, duplicateCount, optOutCount } =
    React.useMemo(() => {
      let valid = 0;
      let invalid = 0;
      let optOut = 0;
      const seen = new Set<string>();
      let duplicate = 0;

      for (const c of selectedCustomers) {
        if (c.marketingOptOut) {
          optOut++;
        }
        const raw = (c.mobile || "").trim();
        const isFormatValid = /^(09|9)[0-9]{9}$/.test(
          raw.replace(/[^\d]/g, ""),
        );
        if (!isFormatValid) {
          invalid++;
        } else {
          const norm = raw.startsWith("0") ? raw : "0" + raw;
          if (seen.has(norm)) {
            duplicate++;
          } else {
            seen.add(norm);
            valid++;
          }
        }
      }

      return {
        validCount: valid,
        invalidCount: invalid,
        duplicateCount: duplicate,
        optOutCount: optOut,
      };
    }, [selectedCustomers]);

  // Handle template selection
  function handleSelectTemplate(tplId: string) {
    setSelectedTemplateId(tplId);
    const found = templates.find((t) => String(t.id) === tplId);
    if (!found) {
      setParamValues({});
      setAutoFillCustomerName({});
      return;
    }
    const nextParams: Record<string, string> = {};
    const nextAuto: Record<string, boolean> = {};
    for (const p of found.parameters) {
      nextParams[p.name] = "";
      const upper = p.name.toUpperCase();
      nextAuto[p.name] =
        upper === "NAME" ||
        upper === "CUSTOMER_NAME" ||
        upper === "CUSTOMERNAME";
    }
    setParamValues(nextParams);
    setAutoFillCustomerName(nextAuto);
    if (!campaignTitle.trim()) {
      setCampaignTitle(`کمپین ${found.title}`.slice(0, MAX_CAMPAIGN_TITLE_LEN));
      setTitleError(null);
    }
  }

  // Toggle select all filtered (allows all contacts, including already-sent-today)
  function handleToggleSelectAllFiltered() {
    const next = new Set(selectedCustomerIds);
    const allSelected =
      filteredCustomers.length > 0 &&
      filteredCustomers.every((c) => next.has(c.id));

    if (allSelected) {
      filteredCustomers.forEach((c) => next.delete(c.id));
    } else {
      filteredCustomers.forEach((c) => next.add(c.id));
    }
    setSelectedCustomerIds(next);
  }

  function handleToggleSingle(c: Customer) {
    const next = new Set(selectedCustomerIds);
    if (next.has(c.id)) {
      next.delete(c.id);
    } else {
      next.add(c.id);
    }
    setSelectedCustomerIds(next);
  }

  const templatePreviewText = React.useMemo(() => {
    if (sendMode === "local") {
      return selectedLocalTemplate?.body || "";
    }
    if (!selectedTemplate) return "";
    let out = selectedTemplate.text;
    for (const p of selectedTemplate.parameters) {
      const replacement = autoFillCustomerName[p.name]
        ? "[نام مشتری]"
        : paramValues[p.name]?.trim() || `#${p.name}#`;
      out = out.replaceAll(`#${p.name}#`, replacement);
    }
    return out;
  }, [sendMode, selectedLocalTemplate, selectedTemplate, paramValues, autoFillCustomerName]);

  // Validate before showing summary modal
  function handleStartSend() {
    const trimmedTitle = campaignTitle.trim();
    if (trimmedTitle.length < 2) {
      const msg = "لطفاً عنوان کمپین را وارد کنید (حداقل ۲ کاراکتر)";
      setTitleError(msg);
      toast.error(msg);
      return;
    }
    if (trimmedTitle.length > MAX_CAMPAIGN_TITLE_LEN) {
      const msg = "عنوان کمپین نباید بیشتر از ۱۰۰ کاراکتر باشد";
      setTitleError(msg);
      toast.error(msg);
      return;
    }
    setTitleError(null);

    if (sendMode === "local") {
      if (!selectedLocalTemplate) {
        toast.error("لطفاً یکی از قالب‌های محلی را انتخاب کنید");
        return;
      }
    } else {
      if (!selectedTemplate) {
        toast.error("لطفاً یکی از قالب‌های تاییدشده پیامک را انتخاب کنید");
        return;
      }

      for (const p of selectedTemplate.parameters) {
        if (autoFillCustomerName[p.name]) {
          continue;
        }
        const val = (paramValues[p.name] || "").trim();
        if (!val) {
          toast.error(`مقدار پارامتر «${p.description || p.name}» الزامی است`);
          return;
        }
        if (val.length > MAX_PARAM_VALUE_LEN) {
          toast.error(
            `مقدار پارامتر «${p.description || p.name}» نباید بیشتر از ۲۵ کاراکتر باشد`,
          );
          return;
        }
      }

      if (isScheduled) {
        if (!scheduledAt) {
          toast.error("لطفاً تاریخ و زمان زمان‌بندی را مشخص کنید");
          return;
        }
        const diffMinutes = (scheduledAt.getTime() - Date.now()) / (1000 * 60);
        if (diffMinutes < 5) {
          toast.error("زمان ارسال زمان‌بندی‌شده باید حداقل ۵ دقیقه در آینده باشد");
          return;
        }
      }
    }

    if (selectedCustomerIds.size === 0) {
      toast.error("حداقل یک مشتری برای ارسال انتخاب کنید");
      return;
    }
    if (validCount === 0) {
      toast.error(
        "هیچ شماره موبایل معتبری در میان موارد انتخاب‌شده وجود ندارد",
      );
      return;
    }

    setShowConfirmModal(true);
  }

  // Execute sending
  async function handleConfirmSend() {
    if (isSubmitting) return;
    if (sendMode === "local" && !selectedLocalTemplate) return;
    if (sendMode === "sms_ir" && !selectedTemplate) return;

    setIsSubmitting(true);
    try {
      const recipientsPayload = selectedCustomers.map((c) => ({
        customerId: c.id,
        customerName: c.name,
        mobile: c.mobile,
      }));

      const idempotencyKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      let res;
      if (sendMode === "local" && selectedLocalTemplate) {
        res = await sendLikeToLikeCampaign(
          {
            title: campaignTitle.trim(),
            localTemplateId: selectedLocalTemplate.id,
            recipients: recipientsPayload,
          },
          idempotencyKey,
        );
      } else if (selectedTemplate) {
        const autoFillFields: Record<string, string> = {};
        const parameters: Record<string, string> = {};
        for (const p of selectedTemplate.parameters) {
          if (autoFillCustomerName[p.name]) {
            autoFillFields[p.name] = "customerName";
          } else {
            parameters[p.name] = (paramValues[p.name] || "").trim();
          }
        }
        const sendDateTimeUnix =
          isScheduled && scheduledAt
            ? Math.floor(scheduledAt.getTime() / 1000)
            : null;

        res = await sendBulkCampaign(
          {
            title: campaignTitle.trim(),
            templateId: selectedTemplate.id,
            parameters,
            autoFillFields:
              Object.keys(autoFillFields).length > 0 ? autoFillFields : undefined,
            recipients: recipientsPayload,
            sendDateTime: sendDateTimeUnix,
          },
          idempotencyKey,
        );
      }

      if (!res) return;

      if (sendMode === "sms_ir" && isScheduled) {
        toast.success("کمپین با موفقیت در سرور زمان‌بندی شد");
      } else if (res.campaign.acceptedCount === 0) {
        toast.error("ارسال پیامک ناموفق بود؛ هیچ پیامکی پذیرفته نشد");
      } else if (res.campaign.acceptedCount < res.campaign.totalRecipients) {
        toast.warning(
          `ارسال ناقص انجام شد (${res.campaign.acceptedCount} از ${res.campaign.totalRecipients} پذیرفته شد)`,
        );
      } else {
        toast.success(
          `ارسال پیامک با موفقیت انجام شد (${res.campaign.acceptedCount} پیامک)`,
        );
      }
      setShowConfirmModal(false);
      onSuccess?.();
      void refreshDailyStatuses(customers);

      if (res.summary && !(sendMode === "sms_ir" && isScheduled)) {
        setSendSummaryModal({
          campaignId: res.campaign.id,
          summary: res.summary,
        });
      } else {
        router.push(`/marketing/campaigns/${res.campaign.id}`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "خطا در ارسال پیامک");
    } finally {
      setIsSubmitting(false);
    }
  }

  const alreadySentSelected = React.useMemo(
    () => selectedCustomers.filter((c) => isCustomerSentToday(c)),
    [selectedCustomers, isCustomerSentToday],
  );

  const allFilteredSelected =
    filteredCustomers.length > 0 &&
    filteredCustomers.every((c) => selectedCustomerIds.has(c.id));

  return (
    <div className="w-full space-y-6">
      {/* Top Banner & Info */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/[0.08] via-primary/[0.03] to-background p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-inner">
              <Megaphone className="size-5" />
            </div>
            <div>
              <h2 className="font-heading text-sm font-semibold sm:text-base text-foreground">
                ارسال کمپین پیامکی
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                ارسال پیامک به مشتریان CRM تنها از طریق قالب‌های تاییدشده در پنل
                sms.ir.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Customers Picker (7 cols) */}
        <div className="space-y-4 lg:col-span-7">
          <Card className="p-4">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-primary" />
                <h3 className="font-semibold">انتخاب مشتریان</h3>
                <Badge variant="secondary" className="text-xs">
                  {selectedCustomerIds.size} نفر انتخاب شده
                </Badge>
              </div>

              {/* Status summary pills */}
              <div className="flex flex-wrap gap-1.5 text-xs">
                {validCount > 0 && (
                  <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium badge-success">
                    {validCount} معتبر
                  </span>
                )}
                {invalidCount > 0 && (
                  <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium badge-destructive">
                    {invalidCount} نامعتبر
                  </span>
                )}
                {duplicateCount > 0 && (
                  <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium badge-warning">
                    {duplicateCount} تکراری
                  </span>
                )}
                {optOutCount > 0 && (
                  <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium badge-violet">
                    {optOutCount} انصراف پیامک
                  </span>
                )}
              </div>
            </div>

            {/* Search & Role Filters */}
            <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="relative">
                <Search className="absolute right-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  placeholder="جستجو بر اساس نام یا شماره..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-9 text-xs"
                />
              </div>
              <SelectField
                value={roleFilter}
                onValueChange={(val) => setRoleFilter(val || "ALL")}
                options={roleOptions}
                placeholder="فیلتر بر اساس نقش"
                triggerClassName="text-xs md:h-9"
              />
            </div>

            {/* Daily Status Filter & Counts */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 p-2 text-[11px]">
              <div className="flex items-center gap-1">
                {[
                  { id: "ALL" as const, label: `همه (${sentTodayCount + notSentTodayCount})` },
                  { id: "NOT_SENT" as const, label: `ارسال نشده (${notSentTodayCount})` },
                  { id: "SENT_TODAY" as const, label: `ارسال شده امروز (${sentTodayCount})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDailyStatusFilter(f.id)}
                    className={cn(
                      "rounded-md px-2.5 py-1 transition-colors",
                      dailyStatusFilter === f.id
                        ? "bg-background font-semibold text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-muted-foreground">
                در صورت انتخاب مخاطب ارسال‌شده امروز، پیش از ارسال هشدار داده می‌شود
              </span>
            </div>

            {/* Select All Checkbox */}
            <div className="mb-2 flex items-center justify-between border-b pb-2 text-xs">
              <label className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={allFilteredSelected}
                  onCheckedChange={handleToggleSelectAllFiltered}
                />
                <span className="font-medium">
                  انتخاب همه موارد این لیست ({filteredCustomers.length} مشتری)
                </span>
              </label>
              {selectedCustomerIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCustomerIds(new Set())}
                  className="text-muted-foreground hover:text-foreground"
                >
                  پاک کردن انتخاب‌ها
                </button>
              )}
            </div>

            {/* Customers list with scroll */}
            <div className="max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
              {loadingCustomers ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  در حال بارگذاری مشتریان...
                </div>
              ) : filteredCustomers.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  مشتری‌ای مطابق با جستجو یافت نشد.
                </div>
              ) : (
                filteredCustomers.map((c) => {
                  const sentToday = isCustomerSentToday(c);
                  const isChecked = selectedCustomerIds.has(c.id);
                  const isOptOut = c.marketingOptOut;
                  return (
                    <div
                      key={c.id}
                      onClick={() => handleToggleSingle(c)}
                      className={cn(
                        "flex cursor-pointer items-center justify-between rounded-lg border p-2.5 text-xs transition-colors",
                        isChecked
                          ? "border-primary/50 bg-primary/5"
                          : "hover:bg-muted/50",
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={() => handleToggleSingle(c)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-foreground">
                              {c.name}
                            </span>
                            {sentToday ? (
                              <Badge
                                variant="outline"
                                className="border-amber-400 bg-amber-50 text-[10px] text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                              >
                                ارسال شده امروز
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="border-emerald-400/60 bg-emerald-50/60 text-[10px] text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                              >
                                ارسال نشده
                              </Badge>
                            )}
                            {isOptOut && (
                              <Badge
                                variant="outline"
                                className="border-rose-400 bg-rose-50 text-[10px] text-rose-600"
                              >
                                عدم تمایل پیامک
                              </Badge>
                            )}
                          </div>
                          <span className="text-muted-foreground font-mono">
                            {c.mobile || "بدون شماره"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {c.roles?.slice(0, 1).map((r) => (
                          <Badge
                            key={r}
                            variant="secondary"
                            className="text-[10px]"
                          >
                            {CUSTOMER_ROLE_LABELS[r]}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>

        {/* Right column: Template Form & Preview (5 cols) */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="space-y-4 p-4">
            <h3 className="font-semibold">تنظیمات کمپین و قالب پیامک</h3>

            {/* Mode A / Mode B Switcher */}
            <div className="grid grid-cols-1 gap-1.5 rounded-xl border bg-muted/40 p-1.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSendMode("sms_ir")}
                className={cn(
                  "rounded-lg px-3 py-2 text-right text-[11px] font-medium transition-all",
                  sendMode === "sms_ir"
                    ? "bg-background text-primary shadow-xs ring-1 ring-primary/20"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                قالب‌های پنل sms.ir (قابل شخصی‌سازی با نام و نام خانوادگی مشتری)
              </button>
              <button
                type="button"
                onClick={() => setSendMode("local")}
                className={cn(
                  "rounded-lg px-3 py-2 text-right text-[11px] font-medium transition-all",
                  sendMode === "local"
                    ? "bg-background text-primary shadow-xs ring-1 ring-primary/20"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                قالب‌های محلی (تبلیغاتی)
              </button>
            </div>

            {/* Campaign Title (REQUIRED) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-muted-foreground">
                  عنوان کمپین (جهت رهگیری در گزارش‌ها){" "}
                  <span className="text-destructive">*</span>
                </label>
                <span className="text-[11px] font-mono text-muted-foreground">
                  {campaignTitle.trim().length}/{MAX_CAMPAIGN_TITLE_LEN}
                </span>
              </div>
              <Input
                placeholder="مثال: اطلاع‌رسانی فایل‌های پاییزه"
                value={campaignTitle}
                maxLength={MAX_CAMPAIGN_TITLE_LEN}
                onChange={(e) => {
                  setCampaignTitle(e.target.value);
                  if (titleError) setTitleError(null);
                }}
                aria-invalid={Boolean(titleError)}
                className={cn("text-xs", titleError && "border-destructive")}
              />
              {titleError && (
                <p className="text-[11px] text-destructive">{titleError}</p>
              )}
            </div>

            {sendMode === "local" ? (
              <LocalTemplatesSection
                selectedTemplateId={selectedLocalTemplate?.id || ""}
                onSelectTemplate={(tpl) => {
                  setSelectedLocalTemplate(tpl);
                  if (tpl && !campaignTitle.trim()) {
                    setCampaignTitle(`کمپین ${tpl.title}`.slice(0, MAX_CAMPAIGN_TITLE_LEN));
                    setTitleError(null);
                  }
                }}
              />
            ) : (
              <>
                {/* Approved sms.ir Template Selector */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-medium text-muted-foreground">
                      استفاده از قالب‌های پیامک{" "}
                      <span className="text-destructive">*</span>
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void loadTemplates(true)}
                      disabled={loadingTemplates}
                      className="h-7 px-2 text-[11px] gap-1"
                    >
                      <RefreshCw
                        className={cn("size-3", loadingTemplates && "animate-spin")}
                      />
                      به‌روزرسانی قالب‌ها
                    </Button>
                  </div>

                  {loadingTemplates ? (
                    <div className="rounded-lg border border-dashed p-3 text-center text-xs text-muted-foreground">
                      در حال دریافت قالب‌های تاییدشده از sms.ir...
                    </div>
                  ) : templatesError ? (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive space-y-2">
                      <p>{templatesError}</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void loadTemplates(true)}
                        className="h-7 text-[11px]"
                      >
                        تلاش مجدد
                      </Button>
                    </div>
                  ) : templates.length === 0 ? (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
                      هنوز قالبی برای کمپین ثبت نشده است. قالب‌ها را در پنل sms.ir
                      ثبت و تایید کنید.
                    </div>
                  ) : (
                    <SelectField
                      value={selectedTemplateId}
                      onValueChange={(val) => handleSelectTemplate(val || "")}
                      options={templateOptions}
                      placeholder="انتخاب قالب تاییدشده..."
                      triggerClassName="text-xs h-9"
                    />
                  )}
                </div>

                {/* Dynamic Template Parameters & Preview */}
                {selectedTemplate && (
                  <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>پیش‌نمایش متن قالب</span>
                        <span className="font-mono">
                          کد قالب: {selectedTemplate.id}
                        </span>
                      </div>
                      <div className="rounded border bg-background p-2.5 text-xs leading-relaxed whitespace-pre-wrap">
                        {templatePreviewText}
                      </div>
                    </div>

                    {selectedTemplate.parameters.length > 0 && (
                      <div className="space-y-2.5 pt-1 border-t">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          پارامترهای قالب (حداکثر ۲۵ کاراکتر)
                        </p>
                        {selectedTemplate.parameters.map((param) => {
                          const isAuto = Boolean(autoFillCustomerName[param.name]);
                          const val = paramValues[param.name] || "";
                          return (
                            <div key={param.name} className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <label className="text-xs font-medium">
                                  {param.description || param.name}{" "}
                                  <span className="text-[10px] font-mono text-muted-foreground">
                                    (#{param.name}#)
                                  </span>
                                </label>
                                {!isAuto && (
                                  <span className="text-[10px] font-mono text-muted-foreground">
                                    {val.length}/{MAX_PARAM_VALUE_LEN}
                                  </span>
                                )}
                              </div>
                              <Input
                                value={isAuto ? "" : val}
                                disabled={isAuto}
                                maxLength={MAX_PARAM_VALUE_LEN}
                                onChange={(e) =>
                                  setParamValues((prev) => ({
                                    ...prev,
                                    [param.name]: e.target.value,
                                  }))
                                }
                                placeholder={
                                  isAuto
                                    ? "تکمیل خودکار از نام هر مشتری در سرور"
                                    : `مقدار ${param.description || param.name}...`
                                }
                                className="text-xs h-8"
                              />
                              <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-muted-foreground">
                                <Checkbox
                                  checked={isAuto}
                                  onCheckedChange={(checked) =>
                                    setAutoFillCustomerName((prev) => ({
                                      ...prev,
                                      [param.name]: Boolean(checked),
                                    }))
                                  }
                                />
                                <span>تکمیل خودکار از نام مشتری در CRM</span>
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Scheduling Toggle */}
                <div className="rounded-lg border p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-medium">
                      <Checkbox
                        checked={isScheduled}
                        onCheckedChange={(checked) => setIsScheduled(Boolean(checked))}
                      />
                      <span>ارسال زمان‌بندی‌شده در آینده</span>
                    </label>
                    <Clock className="size-4 text-muted-foreground" />
                  </div>

                  {isScheduled && (
                    <div className="space-y-2 pt-2 border-t">
                      <div className="space-y-1">
                        <label className="text-[11px] text-muted-foreground">تاریخ و ساعت ارسال</label>
                        <DateTimePicker
                          value={scheduledAt}
                          onChange={setScheduledAt}
                          placeholder="انتخاب تاریخ و ساعت ارسال..."
                          className="md:h-9 text-xs"
                        />
                      </div>
                      <p className="text-[10px] text-amber-600">
                        * حداقل زمان مجاز ۵ دقیقه بعد و حداکثر ۳۶۵ روز در آینده می‌باشد.
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Summary Box */}
            <div className="rounded-lg bg-muted/40 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  تعداد مخاطبان معتبر:
                </span>
                <span className="font-semibold">{validCount} نفر</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">روش ارسال:</span>
                <span className="font-semibold">
                  {sendMode === "local"
                    ? "ارسال نظیربه‌نظیر (قالب محلی)"
                    : "وب‌سرویس قالب‌محور sms.ir"}
                </span>
              </div>
            </div>

            {/* Start Send Button */}
            <Button
              className="w-full flex items-center gap-2"
              onClick={handleStartSend}
              disabled={
                isSubmitting ||
                validCount === 0 ||
                (sendMode === "local"
                  ? !selectedLocalTemplate
                  : loadingTemplates || templates.length === 0 || !selectedTemplate)
              }
            >
              <Send className="size-4" />
              {isSubmitting ? "در حال ارسال..." : "تأیید و شروع ارسال"}
            </Button>
          </Card>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ResponsiveDialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <ResponsiveDialogContent className="sm:max-w-md">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="flex items-center gap-2 text-base font-semibold">
              <AlertCircle className="size-5 text-primary" />
              تأیید نهایی و ارسال کمپین پیامکی
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription className="text-xs">
              لطفاً مشخصات کمپین و قالب انتخاب‌شده را قبل از ارسال نهایی بررسی
              فرمایید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">عنوان کمپین:</span>
              <span className="font-semibold">{campaignTitle.trim()}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">قالب انتخاب‌شده:</span>
              <span className="font-semibold">
                {sendMode === "local"
                  ? `${selectedLocalTemplate?.title} (قالب محلی)`
                  : `${selectedTemplate?.title} (کد ${selectedTemplate?.id})`}
              </span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">
                تعداد مخاطبان معتبر:
              </span>
              <span className="font-semibold text-emerald-600">
                {validCount} شماره
              </span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">زمان ارسال:</span>
              <span>
                {sendMode === "sms_ir" && isScheduled && scheduledAt
                  ? `زمان‌بندی: ${formatJalali(scheduledAt, "yyyy/MM/dd - HH:mm")}`
                  : "ارسال فوری"}
              </span>
            </div>
            <div className="space-y-1 pt-1">
              <span className="text-muted-foreground">پیش‌نمایش پیام:</span>
              <div className="rounded border bg-muted/20 p-2.5 text-xs leading-relaxed max-h-28 overflow-y-auto whitespace-pre-wrap">
                {templatePreviewText}
              </div>
            </div>

            {alreadySentSelected.length > 0 && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-2 text-xs text-amber-900 dark:text-amber-200">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="size-4 shrink-0 text-amber-600" />
                  <span>
                    امروز برای {alreadySentSelected.length} مخاطب زیر پیامک ارسال کرده‌اید؛ مطمئن هستید که دوباره ارسال شود؟
                  </span>
                </div>
                <ul className="max-h-28 space-y-1.5 overflow-y-auto pr-1 text-[11px]">
                  {alreadySentSelected.map((c) => {
                    const norm = normalizeIranMobileClient(c.mobile);
                    const info = norm ? dailyStatuses[norm] : undefined;
                    const sentSummary =
                      info?.messageText || info?.campaignTitle || "پیامک بازاریابی";
                    return (
                      <li key={c.id} className="rounded bg-background/60 p-1.5">
                        <span className="font-semibold">{c.name}</span>{" "}
                        <span className="font-mono text-muted-foreground">
                          ({c.mobile})
                        </span>
                        : «{sentSummary.length > 70 ? `${sentSummary.slice(0, 70)}...` : sentSummary}»
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          <ResponsiveDialogFooter className="gap-2 sm:justify-start">
            <Button
              type="button"
              onClick={handleConfirmSend}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              {isSubmitting ? "در حال ارسال پیام‌ها..." : "تأیید و ارسال قطعی"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowConfirmModal(false)}
              disabled={isSubmitting}
            >
              انصراف
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      {/* Post-Send Summary Dialog */}
      <ResponsiveDialog
        open={Boolean(sendSummaryModal)}
        onOpenChange={(open) => {
          if (!open) setSendSummaryModal(null);
        }}
      >
        <ResponsiveDialogContent className="sm:max-w-md">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="text-base font-semibold">
              گزارش نتیجه ارسال کمپین
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription className="text-xs">
              خلاصه وضعیت مخاطبان در این کمپین:
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          {sendSummaryModal && (
            <div className="grid grid-cols-2 gap-2 py-2 text-xs">
              <div className="rounded-lg border bg-emerald-50/60 p-3 dark:bg-emerald-950/30">
                <div className="text-muted-foreground">ارسال موفق</div>
                <div className="mt-1 text-lg font-bold text-emerald-600">
                  {sendSummaryModal.summary.sent}
                </div>
              </div>
              <div className="rounded-lg border bg-amber-50/60 p-3 dark:bg-amber-950/30">
                <div className="text-muted-foreground">رد شده (تکراری امروز)</div>
                <div className="mt-1 text-lg font-bold text-amber-600">
                  {sendSummaryModal.summary.skippedDuplicate}
                </div>
              </div>
              <div className="rounded-lg border bg-muted/40 p-3">
                <div className="text-muted-foreground">شماره نامعتبر</div>
                <div className="mt-1 text-lg font-bold">
                  {sendSummaryModal.summary.invalid}
                </div>
              </div>
              <div className="rounded-lg border bg-rose-50/60 p-3 dark:bg-rose-950/30">
                <div className="text-muted-foreground">ناموفق</div>
                <div className="mt-1 text-lg font-bold text-rose-600">
                  {sendSummaryModal.summary.failed}
                </div>
              </div>
            </div>
          )}

          <ResponsiveDialogFooter className="gap-2 sm:justify-start">
            {sendSummaryModal && (
              <Button
                type="button"
                onClick={() => {
                  const cid = sendSummaryModal.campaignId;
                  setSendSummaryModal(null);
                  router.push(`/marketing/campaigns/${cid}`);
                }}
              >
                مشاهده جزئیات کمپین
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => setSendSummaryModal(null)}
            >
              بستن
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}
