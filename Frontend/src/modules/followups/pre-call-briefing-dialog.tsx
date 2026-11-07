"use client";

/**
 * Pre-Call Briefing Dialog (Phase 3):
 * Prepares consultant before calling the client:
 * 1. 3-line AI executive summary of customer/lead card
 * 2. Real-time matching newly added properties
 * 3. Auto-generated brand communication drafts (SMS / WhatsApp)
 */

import * as React from "react";
import {
  Building2Icon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  HelpCircleIcon,
  LightbulbIcon,
  Loader2Icon,
  MessageSquareIcon,
  PhoneCallIcon,
  RotateCwIcon,
  SparklesIcon,
  TargetIcon,
  UserCheckIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getPreCallBriefing,
  type AIBriefingPropertyItem,
  type AIPreCallBriefingResponse,
} from "@/services/activity-service";
import type { Activity, Customer } from "@/types";
import { formatCurrency, formatNumber } from "@/utils/format";
import { normalizeIranMobile } from "@/utils/phone";
import { cn } from "@/lib/utils";

export interface PreCallBriefingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activity: Activity;
  customer?: Pick<Customer, "id" | "name" | "mobile" | "phone" | "contactRestricted">;
  /** Optional preloaded briefing data (e.g. for mockups or tests). */
  preloadedData?: AIPreCallBriefingResponse | null;
}

export function PreCallBriefingDialog({
  open,
  onOpenChange,
  activity,
  customer,
  preloadedData,
}: PreCallBriefingDialogProps) {
  const [data, setData] = React.useState<AIPreCallBriefingResponse | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [copiedDraftKey, setCopiedDraftKey] = React.useState<string | null>(null);

  const fetchBriefing = React.useCallback(async () => {
    if (preloadedData) {
      setData(preloadedData);
      return;
    }
    if (!activity.id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getPreCallBriefing(activity.id);
      setData(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "خطا در دریافت آماده‌سازی هوشمند پیگیری";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [activity.id, preloadedData]);

  React.useEffect(() => {
    if (open) {
      void fetchBriefing();
    } else {
      setData(null);
      setError(null);
      setCopiedDraftKey(null);
    }
  }, [open, fetchBriefing]);

  const copyToClipboard = (text: string, key: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedDraftKey(key);
    toast.success("متن پیش‌نویس در حافظه کپی شد");
    setTimeout(() => {
      setCopiedDraftKey((prev) => (prev === key ? null : prev));
    }, 2500);
  };

  const customerMobile = customer?.mobile || customer?.phone || "";
  const normalizedMobile = normalizeIranMobile(customerMobile);
  const telHref = normalizedMobile ? `tel:${normalizedMobile}` : customerMobile ? `tel:${customerMobile}` : null;

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="sm:max-w-3xl md:max-w-4xl max-h-[90vh] overflow-y-auto sm:p-6" dir="rtl">
        <ResponsiveDialogHeader className="space-y-1.5 pb-2 border-b">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <SparklesIcon className="size-5" />
              </div>
              <div>
                <ResponsiveDialogTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                  <span>آماده‌سازی قبل از پیگیری (Pre-Call Briefing)</span>
                  <Badge variant="outline" className="text-[11px] font-normal border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 bg-sky-50/50 dark:bg-sky-950/30">
                    هوش مصنوعی
                  </Badge>
                </ResponsiveDialogTitle>
                <ResponsiveDialogDescription className="text-xs text-muted-foreground mt-0.5">
                  خلاصه ۳ خطی کارت مشتری، تطبیق بلادرنگ فایل‌های جدید و پیش‌نویس پیام‌های ارتباطی
                </ResponsiveDialogDescription>
              </div>
            </div>

            {telHref && !customer?.contactRestricted ? (
              <a
                href={telHref}
                className={cn(
                  buttonVariants({ variant: "default", size: "sm" }),
                  "gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shrink-0",
                )}
                title="تماس تلفنی با مشتری"
              >
                <PhoneCallIcon className="size-4" />
                <span className="hidden sm:inline text-xs font-medium">تماس با مشتری</span>
              </a>
            ) : null}
          </div>
        </ResponsiveDialogHeader>

        {loading ? (
          <div className="py-14 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2Icon className="size-8 animate-spin text-sky-600" />
            <p className="text-xs sm:text-sm animate-pulse">در حال تحلیل سوابق، تطبیق بلادرنگ فایل‌ها و استخراج بریف هوشمند...</p>
          </div>
        ) : error ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-destructive font-medium">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void fetchBriefing()} className="gap-1.5">
              <RotateCwIcon className="size-3.5" />
              <span>تلاش مجدد</span>
            </Button>
          </div>
        ) : data ? (
          <div className="space-y-5 pt-2">
            {/* 1. Three-Line Executive Summary Card */}
            <div className="rounded-xl border border-sky-200/80 bg-gradient-to-br from-sky-50/60 via-background to-indigo-50/30 p-4 dark:border-sky-900/50 dark:from-sky-950/20 dark:to-indigo-950/10 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-xs font-bold text-sky-900 dark:text-sky-200">
                  <UserCheckIcon className="size-4 text-sky-600 dark:text-sky-400" />
                  <span>خلاصه ۳ خطی کارت مشتری / لید</span>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {activity.title}
                </span>
              </div>

              <div className="space-y-2.5">
                {data.threeLineSummary.map((line, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-foreground/90">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-sky-200/70 text-[11px] font-bold text-sky-900 dark:bg-sky-800 dark:text-sky-100 mt-0.5">
                      {idx + 1}
                    </span>
                    <p className="leading-relaxed font-medium">{line}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Key Talking Points */}
            {data.keyTalkingPoints && data.keyTalkingPoints.length > 0 ? (
              <div className="rounded-lg border bg-card p-3.5 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-foreground text-xs">
                  <LightbulbIcon className="size-4 text-amber-500" />
                  <span>نکات کلیدی برای مشاور در طول مکالمه</span>
                </div>
                <ul className="space-y-1.5 pr-1">
                  {data.keyTalkingPoints.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2 text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
                      <span className="leading-relaxed">{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* 3. Real-Time Matched Properties */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <Building2Icon className="size-4 text-indigo-600 dark:text-indigo-400" />
                  <span>تطبیق بلادرنگ فایل‌های جدید با درخواست مشتری</span>
                  {data.matchedProperties.length > 0 ? (
                    <Badge variant="secondary" className="text-[11px] h-5 px-1.5 font-normal">
                      {data.matchedProperties.length} فایل پیشنهادی
                    </Badge>
                  ) : null}
                </div>
                <span className="text-[11px] text-muted-foreground">جهت پیشنهاد در تماس</span>
              </div>

              {data.matchedProperties.length === 0 ? (
                <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                  هیچ فایل جدیدی با مشخصات و بودجه فعلی مشتری مطابقت نیافت.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {data.matchedProperties.map((prop) => (
                    <PropertyMiniCard key={prop.propertyId || prop.code} prop={prop} />
                  ))}
                </div>
              )}
            </div>

            {/* 4. Communication Drafts (SMS / WhatsApp) */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <MessageSquareIcon className="size-4 text-emerald-600 dark:text-emerald-400" />
                  <span>پیش‌نویس پیام‌های ارتباطی (SMS / پیام‌رسان)</span>
                </div>
                <span className="text-[11px] text-muted-foreground">لحن محترمانه برند</span>
              </div>

              <Tabs defaultValue="reminder" className="w-full">
                <TabsList className="grid w-full grid-cols-3 h-8 text-xs">
                  <TabsTrigger value="reminder" className="text-xs">یادآوری قرار / تماس</TabsTrigger>
                  <TabsTrigger value="followup" className="text-xs">پیگیری پس از جلسه</TabsTrigger>
                  <TabsTrigger value="options" className="text-xs">پیشنهاد فایل جدید</TabsTrigger>
                </TabsList>

                <TabsContent value="reminder" className="mt-2">
                  <DraftBox
                    title="متن پیامک یادآوری قرار بازدید یا جلسه"
                    content={data.communicationDrafts.visitReminder}
                    draftKey="reminder"
                    isCopied={copiedDraftKey === "reminder"}
                    onCopy={() => copyToClipboard(data.communicationDrafts.visitReminder, "reminder")}
                  />
                </TabsContent>

                <TabsContent value="followup" className="mt-2">
                  <DraftBox
                    title="متن پیام تشکر و پیگیری پس از جلسه یا بازدید"
                    content={data.communicationDrafts.postMeetingFollowup}
                    draftKey="followup"
                    isCopied={copiedDraftKey === "followup"}
                    onCopy={() => copyToClipboard(data.communicationDrafts.postMeetingFollowup, "followup")}
                  />
                </TabsContent>

                <TabsContent value="options" className="mt-2">
                  <DraftBox
                    title="متن پیام معرفی فایل‌های جدید ملکی"
                    content={data.communicationDrafts.newOptionsPitch}
                    draftKey="options"
                    isCopied={copiedDraftKey === "options"}
                    onCopy={() => copyToClipboard(data.communicationDrafts.newOptionsPitch, "options")}
                  />
                </TabsContent>
              </Tabs>
            </div>
          </div>
        ) : null}

        <ResponsiveDialogFooter className="pt-3 border-t flex flex-row items-center justify-between sm:justify-between">
          <div className="text-[11px] text-muted-foreground">
            {data?.engine ? `موتور هوش مصنوعی: ${data.engine}` : ""}
          </div>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            بستن
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function PropertyMiniCard({ prop }: { prop: AIBriefingPropertyItem }) {
  const priceDisplay = React.useMemo(() => {
    if (prop.dealType === "RENT") {
      const parts = [];
      if (prop.mortgage > 0) parts.push(`رهن: ${formatCurrency(prop.mortgage)}`);
      if (prop.rent > 0) parts.push(`اجاره: ${formatCurrency(prop.rent)}`);
      return parts.join(" - ") || "توافقی";
    }
    return prop.price > 0 ? formatCurrency(prop.price) : "توافقی";
  }, [prop]);

  return (
    <div className="rounded-lg border bg-card p-3 text-xs space-y-2 hover:border-sky-300 dark:hover:border-sky-800 transition-colors">
      <div className="flex items-start justify-between gap-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-foreground line-clamp-1">
          <Badge variant="outline" className="text-[10px] h-4.5 px-1 font-mono font-bold bg-muted/60">
            {prop.code || "ملک"}
          </Badge>
          <span className="truncate">{prop.title}</span>
        </div>
        {prop.score > 0 ? (
          <Badge variant="secondary" className="text-[10px] h-4.5 px-1 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300 font-bold shrink-0">
            {prop.score}٪ تطابق
          </Badge>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-[11px]">
        {prop.district ? <span>محله: {prop.district}</span> : null}
        {prop.area > 0 ? <span>{formatNumber(prop.area)} متر</span> : null}
        {prop.rooms > 0 ? <span>{prop.rooms} خواب</span> : null}
      </div>

      <div className="text-xs font-semibold text-primary pt-0.5">
        {priceDisplay}
      </div>

      {prop.reasons && prop.reasons.length > 0 ? (
        <div className="flex flex-wrap gap-1 pt-1 border-t border-border/50">
          {prop.reasons.slice(0, 3).map((r, i) => (
            <span key={i} className="text-[10px] text-muted-foreground bg-muted/50 rounded px-1.5 py-0.5">
              {r}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function DraftBox({
  title,
  content,
  draftKey,
  isCopied,
  onCopy,
}: {
  title: string;
  content: string;
  draftKey: string;
  isCopied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-muted-foreground">{title}</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 gap-1 px-2 text-xs"
          onClick={onCopy}
        >
          {isCopied ? (
            <>
              <CheckIcon className="size-3 text-emerald-600" />
              <span className="text-emerald-600 font-medium text-[11px]">کپی شد</span>
            </>
          ) : (
            <>
              <CopyIcon className="size-3 text-muted-foreground" />
              <span className="text-[11px]">کپی متن پیامک</span>
            </>
          )}
        </Button>
      </div>

      <div className="rounded bg-background p-2.5 text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed border font-sans select-all">
        {content}
      </div>
    </div>
  );
}
