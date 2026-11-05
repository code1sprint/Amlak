"use client";

import * as React from "react";
import {
  CheckCircle2,
  KeyRound,
  RefreshCw,
  Save,
  Server,
  ShieldAlert,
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
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function SMSSettingsTab() {
  const [settings, setSettings] = React.useState<MarketingSettings | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  // Form fields
  const [apiKey, setApiKey] = React.useState("");
  const [baseUrl, setBaseUrl] = React.useState("https://api.sms.ir/v1");
  const [defaultLine, setDefaultLine] = React.useState("");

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
      const data = await getMarketingSettings();
      setSettings(data);
      setApiKey(data.apiKey);
      setBaseUrl(data.baseUrl || "https://api.sms.ir/v1");
      setDefaultLine(data.defaultLine || "");
    } catch (err: any) {
      toast.error(err?.message || "خطا در دریافت تنظیمات پیامک");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  async function handleSave() {
    setSaving(true);
    try {
      const updated = await updateMarketingSettings({
        apiKey: apiKey.trim(),
        baseUrl: baseUrl.trim(),
        defaultLine: defaultLine.trim(),
      });
      setSettings(updated);
      setApiKey(updated.apiKey);
      toast.success("تنظیمات سامانه پیامک با موفقیت ذخیره شد");
      void handleTestConnection();
    } catch (err: any) {
      toast.error(err?.message || "خطا در ذخیره تنظیمات");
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
      toast.success("ارتباط با سامانه SMS.ir با موفقیت برقرار شد");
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

  return (
    <div className="max-w-3xl space-y-6">
      {/* Security alert card */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs text-foreground">
        <ShieldAlert className="size-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-semibold text-amber-700">تنظیمات محرمانه سوپرادمین</span>
          <p className="text-muted-foreground leading-relaxed">
            کلید API سامانه SMS.ir منحصراً در سرور ذخیره می‌شود و هرگز به مرورگر کاربران عادی ارسال نمی‌گردد. مقدار کلید در این صفحه همواره به‌صورت ماسک‌شده نمایش داده می‌شود.
          </p>
        </div>
      </div>

      <Card className="p-6 space-y-5">
        <h3 className="font-semibold text-base flex items-center gap-2">
          <Server className="size-4 text-primary" />
          تنظیمات اتصال به سرویس SMS.ir
        </h3>

        {/* API Key */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <KeyRound className="size-3.5" />
              کلید دسترسی (X-API-KEY)
            </label>
            {settings?.hasApiKey && (
              <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium badge-success">
                کلید فعال است
              </span>
            )}
          </div>
          <Input
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="کلید API جدید را وارد کنید..."
            className="text-xs font-mono text-left"
            dir="ltr"
          />
          <p className="text-[11px] text-muted-foreground">
            در صورت عدم تغییر، کلید قبلی حفظ خواهد شد. برای تغییر، مقدار جدید کلید را جایگزین کنید.
          </p>
        </div>

        {/* Base URL */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <Server className="size-3.5" />
            آدرس ریشه سرویس (Base URL)
          </label>
          <Input
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://api.sms.ir/v1"
            className="text-xs font-mono text-left"
            dir="ltr"
          />
        </div>

        {/* Default Line */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <Smartphone className="size-3.5" />
            شماره خط پیش‌فرض ارسال
          </label>
          <Input
            value={defaultLine}
            onChange={(e) => setDefaultLine(e.target.value)}
            placeholder="مثال: 30004505000017"
            className="text-xs font-mono text-left"
            dir="ltr"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 text-xs"
          >
            <Save className="size-3.5" />
            {saving ? "در حال ذخیره..." : "ذخیره تنظیمات"}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleTestConnection}
            disabled={testingConnection}
            className="flex items-center gap-1.5 text-xs"
          >
            <RefreshCw className={testingConnection ? "size-3.5 animate-spin" : "size-3.5"} />
            {testingConnection ? "در حال بررسی..." : "تست اتصال و دریافت اعتبار"}
          </Button>
        </div>

        {/* Test Result Box */}
        {testResult && (
          <div
            className={`rounded-lg border p-3.5 text-xs space-y-2 ${
              testResult.success
                ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-800"
                : "bg-destructive/5 border-destructive/20 text-destructive"
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {testResult.success ? (
                <>
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  اتصال به سامانه با موفقیت برقرار شد
                </>
              ) : (
                <>
                  <ShieldAlert className="size-4 text-destructive" />
                  برقراری ارتباط با خطا مواجه شد
                </>
              )}
            </div>

            {testResult.success ? (
              <div className="space-y-1 pt-1 text-muted-foreground">
                <div className="flex justify-between">
                  <span>اعتبار فعلی پنل:</span>
                  <span className="font-semibold text-foreground">
                    {testResult.credit?.toLocaleString("fa-IR")} ریال
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>خطوط در دسترس:</span>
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
