"use client";

import * as React from "react";
import { Eye, EyeOff, KeyRound, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getAISettings, updateAISettings, type AISettings } from "@/services/ai-usage-service";

interface AIApiKeyCardProps {
  onUpdated?: () => void;
}

export function AIApiKeyCard({ onUpdated }: AIApiKeyCardProps) {
  const [settings, setSettings] = React.useState<AISettings | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [apiKeyInput, setApiKeyInput] = React.useState("");
  const [showKey, setShowKey] = React.useState(false);

  const loadSettings = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAISettings();
      setSettings(data);
    } catch {
      toast.error("خطا در دریافت تنظیمات کلید API هوش مصنوعی");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = apiKeyInput.trim();
    if (!trimmed) {
      toast.error("لطفاً کلید API را وارد کنید");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateAISettings({ apiKey: trimmed });
      setSettings(updated);
      setApiKeyInput("");
      setShowKey(false);
      toast.success("کلید API سرویس هوش مصنوعی با موفقیت ذخیره شد");
      onUpdated?.();
    } catch {
      toast.error("خطا در ذخیره کلید API");
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    try {
      const updated = await updateAISettings({ clearApiKey: true });
      setSettings(updated);
      setApiKeyInput("");
      toast.success("کلید پنل حذف شد و به تنظیمات پیش‌فرض (.env) بازگشت");
      onUpdated?.();
    } catch {
      toast.error("خطا در حذف کلید پنل");
    } finally {
      setSaving(false);
    }
  };

  const statusBadge = React.useMemo(() => {
    if (loading || !settings) {
      return <Badge variant="outline">در حال بررسی...</Badge>;
    }
    if (settings.apiKeyFromPanel) {
      return <Badge variant="secondary">تنظیم‌شده از پنل</Badge>;
    }
    if (settings.apiKeyConfigured) {
      return <Badge variant="outline">تنظیم‌شده از env</Badge>;
    }
    return <Badge variant="destructive">تنظیم‌نشده</Badge>;
  }, [loading, settings]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">کلید دسترسی سرویس هوش مصنوعی (AvalAI)</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            {settings?.apiKeyMasked ? (
              <code dir="ltr" className="rounded bg-muted px-2 py-0.5 text-xs font-mono text-muted-foreground">
                {settings.apiKeyMasked}
              </code>
            ) : null}
            {statusBadge}
          </div>
        </div>
        <CardDescription className="text-xs">
          کلید ثبت‌شده در پنل بلافاصله در تمام بخش‌های هوش مصنوعی استفاده می‌شود؛ در صورت حذف، از مقدار فایل env سرور استفاده خواهد شد.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="ai-api-key-input" className="text-xs">
              کلید جدید API
            </Label>
            <div className="relative">
              <Input
                id="ai-api-key-input"
                type={showKey ? "text" : "password"}
                dir="ltr"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="aa-..."
                autoComplete="off"
                disabled={loading || saving}
                className="pl-10 font-mono text-sm"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute inset-y-0 left-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                aria-label={showKey ? "مخفی کردن کلید" : "نمایش کلید"}
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={loading || saving || !apiKeyInput.trim()} className="gap-1.5">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              ذخیره کلید
            </Button>

            {settings?.apiKeyFromPanel ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleClear}
                disabled={loading || saving}
                className="gap-1.5 text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
                حذف کلید پنل
              </Button>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
