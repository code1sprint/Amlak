"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Info,
  RefreshCw,
  Save,
  Server,
  Settings,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";

import type { MarketingSettings } from "@/types";
import {
  getMarketingSettings,
  getSMSCredit,
  getSMSLines,
  updateMarketingSettings,
} from "@/services/marketing-service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { SelectField, type SelectOption } from "@/components/ui/select-field";

export function SMSSettingsTab() {
  const [settings, setSettings] = React.useState<MarketingSettings | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  // Form fields
  const [defaultLine, setDefaultLine] = React.useState("");
  const [lines, setLines] = React.useState<string[]>([]);

  // Test status
  const [testingConnection, setTestingConnection] = React.useState(false);
  const [testResult, setTestResult] = React.useState<{
    success: boolean;
    credit?: number;
    lines?: string[];
    error?: string;
  } | null>(null);

  const fetchSettings = React.useCallback(async () => {
    setLoading(true);
    try {
      const [data, linesRes] = await Promise.all([
        getMarketingSettings(),
        getSMSLines().catch(() => ({ lines: [] })),
      ]);
      setSettings(data);
      setDefaultLine(data.defaultLine || "");
      if (linesRes.lines && linesRes.lines.length > 0) {
        setLines(linesRes.lines);
      }
    } catch (err: any) {
      toast.error(err?.message || "خطا در دریافت تنظیمات پیامک");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  async function handleSaveLine() {
    setSaving(true);
    try {
      const updated = await updateMarketingSettings({
        apiKey: "", // keep existing/global key
        baseUrl: settings?.baseUrl || "https://api.sms.ir/v1",
        defaultLine: defaultLine.trim(),
      });
      setSettings(updated);
      toast.success("خط پیش‌فرض ارسال پیامک مارکتینگ با موفقیت ذخیره شد");
    } catch (err: any) {
      toast.error(err?.message || "خطا در ذخیره خط پیش‌فرض");
    } finally {
      setSaving(false);
    }
  }

  async function handleTestConnection() {
    setTestingConnection(true);
    setTestResult(null);
    try {
      const [creditRes, linesRes] = await Promise.all([
        getSMSCredit(),
        getSMSLines(),
      ]);
      setTestResult({
        success: true,
        credit: creditRes.credit,
        lines: linesRes.lines,
      });
      if (linesRes.lines && linesRes.lines.length > 0) {
        setLines(linesRes.lines);
      }
      toast.success("ارتباط با سامانه SMS.ir برقرار است");
    } catch (err: any) {
      setTestResult({
        success: false,
        error: err?.message || "خطا در برقراری ارتباط با سامانه",
      });
      toast.error("برقراری ارتباط با سامانه پیامک ناموفق بود");
    } finally {
      setTestingConnection(false);
    }
  }

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        در حال بارگذاری تنظیمات...
      </div>
    );
  }

  const lineSelectOptions: SelectOption[] = lines.map((ln) => ({
    value: ln,
    label: ln,
  }));

  return (
    <div className="w-full space-y-6">
      {/* Centralized Settings Notification Card */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/[0.08] via-primary/[0.03] to-background p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-inner">
              <Info className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-sm font-semibold sm:text-base text-foreground">
                  اتصال متمرکز به سامانه پیامک (SMS.ir)
                </h2>
                {settings?.hasApiKey ? (
                  <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px] py-0 px-1.5 font-normal">
                    کلید API فعال است
                  </Badge>
                ) : (
                  <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[10px] py-0 px-1.5 font-normal">
                    کلید API تنظیم نشده
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                کلید دسترسی و اتصال اصلی به سرویس پیامک SMS.ir به صورت متمرکز در بخش تنظیمات پیامکی سیستم مدیریت می‌شود و تمامی ماژول‌های CRM و مارکتینگ از آن بهره می‌برند.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/settings?tab=sms" className="shrink-0">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <Settings className="size-3.5" />
                <span>مدیریت کلید در تنظیمات سیستم</span>
                <ExternalLink className="size-3" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Marketing Line Configuration */}
      <Card className="p-6 space-y-5">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="font-semibold text-base flex items-center gap-2">
            <Smartphone className="size-4 text-primary" />
            تنظیم خط اختصاصی ارسال کمپین‌ها
          </h3>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleTestConnection}
            disabled={testingConnection}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className={testingConnection ? "size-3.5 animate-spin" : "size-3.5"} />
            استعلام خطوط و اعتبار
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              شماره خط پیش‌فرض برای کمپین‌های تبلیغاتی و نظیر‌به‌نظیر
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {lineSelectOptions.length > 0 ? (
                <SelectField
                  value={defaultLine}
                  onValueChange={(val) => setDefaultLine(val)}
                  options={lineSelectOptions}
                  placeholder="انتخاب از خطوط فعال پنل..."
                  triggerClassName="text-xs font-mono h-9"
                />
              ) : null}
              <Input
                value={defaultLine}
                onChange={(e) => setDefaultLine(e.target.value)}
                placeholder="شماره خط (مثال: 30004505000017)"
                className="text-xs font-mono text-left h-9"
                dir="ltr"
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              می‌توانید شماره خط اختصاصی تبلیغاتی خود را از خطوط استعلام‌شده انتخاب کرده یا مستقیماً تایپ کنید.
            </p>
          </div>

          <div className="flex justify-start pt-2">
            <Button
              onClick={handleSaveLine}
              disabled={saving}
              className="flex items-center gap-1.5 text-xs"
            >
              <Save className="size-3.5" />
              {saving ? "در حال ذخیره..." : "ذخیره خط پیش‌فرض مارکتینگ"}
            </Button>
          </div>
        </div>

        {/* Test Result Box */}
        {testResult && (
          <div
            className={`rounded-lg border p-3.5 text-xs space-y-2 mt-4 ${
              testResult.success
                ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                : "bg-destructive/5 border-destructive/20 text-destructive"
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {testResult.success ? (
                <>
                  <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                  اتصال به سامانه پیامک برقرار است
                </>
              ) : (
                <>
                  <Server className="size-4 text-destructive" />
                  برقراری ارتباط با خطا مواجه شد
                </>
              )}
            </div>

            {testResult.success ? (
              <div className="space-y-1.5 pt-1 text-muted-foreground">
                <div className="flex justify-between">
                  <span>اعتبار فعلی اکانت:</span>
                  <span className="font-semibold text-foreground">
                    {testResult.credit?.toLocaleString("fa-IR")} ریال
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>خطوط فعال در پنل:</span>
                  <span className="font-mono text-foreground">
                    {testResult.lines && testResult.lines.length > 0
                      ? testResult.lines.join(", ")
                      : "خطی یافت نشد"}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-[11px] leading-relaxed">{testResult.error}</p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
