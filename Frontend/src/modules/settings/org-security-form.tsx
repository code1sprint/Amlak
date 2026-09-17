"use client";

/**
 * Organizational security policy form — SETTINGS-gated admin editor.
 */

import * as React from "react";
import {
  BellIcon,
  KeyRoundIcon,
  Loader2Icon,
  ShieldCheckIcon,
  TimerIcon,
} from "lucide-react";
import { toast } from "sonner";

import { PermissionAction, PermissionModule, USER_ROLE_LABELS } from "@/constants";
import { UserRole } from "@/types";
import type { SecurityPolicy } from "@/types";
import { usePermissionStore } from "@/store/permission-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/shared";
import { ApiError } from "@/services/http-client";
import * as securityPolicyService from "@/services/security-policy-service";

const ROLE_OPTIONS: UserRole[] = [
  UserRole.SUPER_ADMIN,
  UserRole.MANAGER,
  UserRole.CONSULTANT,
  UserRole.ASSISTANT,
];

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 sm:p-6">
      <div className="mb-1 flex items-center gap-2">
        <Icon className="h-5 w-5 shrink-0 text-primary" />
        <h3 className="text-base font-semibold sm:text-lg">{title}</h3>
      </div>
      <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border p-3">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm font-medium leading-snug">{title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        className="mt-0.5 shrink-0"
      />
    </div>
  );
}

export function OrgSecurityForm() {
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canUpdate = hasPermission(
    PermissionModule.SETTINGS,
    PermissionAction.UPDATE,
  );

  const [form, setForm] = React.useState<SecurityPolicy | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const policy = await securityPolicyService.getSecurityPolicy();
      setForm(policy);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "بارگذاری سیاست امنیتی ناموفق بود",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  function patch<K extends keyof SecurityPolicy>(key: K, value: SecurityPolicy[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  function toggleRole(role: UserRole, checked: boolean) {
    setForm((prev) => {
      if (!prev) return prev;
      const set = new Set(prev.require2FARoles);
      if (checked) set.add(role);
      else set.delete(role);
      return { ...prev, require2FARoles: Array.from(set) };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form || !canUpdate) {
      toast.error("مجوز ویرایش تنظیمات را ندارید");
      return;
    }
    if (form.passwordMinLength < 6) {
      toast.error("حداقل طول رمز عبور باید ۶ یا بیشتر باشد");
      return;
    }
    setSaving(true);
    try {
      const updated = await securityPolicyService.updateSecurityPolicy({
        passwordMinLength: form.passwordMinLength,
        passwordRequireNumber: form.passwordRequireNumber,
        passwordRequireLetter: form.passwordRequireLetter,
        passwordRequireSpecial: form.passwordRequireSpecial,
        sessionIdleTimeoutMinutes: form.sessionIdleTimeoutMinutes,
        sessionMaxAgeMinutes: form.sessionMaxAgeMinutes,
        maxConcurrentSessions: form.maxConcurrentSessions,
        require2FAGlobal: form.require2FAGlobal,
        require2FARoles: form.require2FARoles,
        notifyOnNewLogin: form.notifyOnNewLogin,
        notifyOnPasswordChange: form.notifyOnPasswordChange,
      });
      setForm(updated);
      toast.success("سیاست امنیت سازمانی ذخیره شد");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "ذخیره سیاست امنیتی ناموفق بود",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" />
        در حال بارگذاری سیاست امنیتی…
      </div>
    );
  }

  if (error || !form) {
    return (
      <EmptyState
        icon={ShieldCheckIcon}
        title="خطا در بارگذاری"
        description={error ?? "سیاست امنیتی یافت نشد"}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-4 sm:space-y-6">
      <Section
        icon={KeyRoundIcon}
        title="سیاست رمز عبور"
        description="این قوانین هنگام تغییر رمز و ایجاد/بازنشانی رمز کاربر اعمال می‌شوند."
      >
        <div className="space-y-2">
          <Label htmlFor="pw-min">حداقل طول رمز عبور</Label>
          <Input
            id="pw-min"
            type="number"
            min={6}
            max={128}
            dir="ltr"
            className="max-w-[10rem]"
            disabled={!canUpdate}
            value={form.passwordMinLength}
            onChange={(e) =>
              patch("passwordMinLength", Number(e.target.value) || 6)
            }
          />
        </div>
        <ToggleRow
          title="الزام حرف انگلیسی"
          description="رمز باید حداقل یک حرف بزرگ و یک حرف کوچک انگلیسی (A–Z / a–z) داشته باشد؛ حروف غیر انگلیسی مجاز نیست."
          checked={form.passwordRequireLetter}
          disabled={!canUpdate}
          onCheckedChange={(v) => patch("passwordRequireLetter", v)}
        />
        <ToggleRow
          title="الزام عدد"
          description="رمز باید حداقل یک رقم داشته باشد."
          checked={form.passwordRequireNumber}
          disabled={!canUpdate}
          onCheckedChange={(v) => patch("passwordRequireNumber", v)}
        />
        <ToggleRow
          title="الزام نویسهٔ ویژه"
          description="رمز باید حداقل یک نویسهٔ ویژه (!@#…) داشته باشد."
          checked={form.passwordRequireSpecial}
          disabled={!canUpdate}
          onCheckedChange={(v) => patch("passwordRequireSpecial", v)}
        />
      </Section>

      <Section
        icon={TimerIcon}
        title="سیاست نشست"
        description="مهلت بیکاری و عمر نشست روی نشست‌های سرور اعمال می‌شود. عمر توکن دسترسی کوتاه از متغیر محیطی است و از اینجا تغییر نمی‌کند."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="idle-min">مهلت بیکاری (دقیقه)</Label>
            <Input
              id="idle-min"
              type="number"
              min={0}
              dir="ltr"
              disabled={!canUpdate}
              value={form.sessionIdleTimeoutMinutes}
              onChange={(e) =>
                patch(
                  "sessionIdleTimeoutMinutes",
                  Math.max(0, Number(e.target.value) || 0),
                )
              }
            />
            <p className="text-xs text-muted-foreground">
              ۰ یعنی غیرفعال. پیش‌فرض پیشنهادی: ۳۰.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="max-age">حداکثر عمر نشست (دقیقه)</Label>
            <Input
              id="max-age"
              type="number"
              min={0}
              dir="ltr"
              disabled={!canUpdate}
              value={form.sessionMaxAgeMinutes}
              onChange={(e) =>
                patch(
                  "sessionMaxAgeMinutes",
                  Math.max(0, Number(e.target.value) || 0),
                )
              }
            />
            <p className="text-xs text-muted-foreground">
              روی عمر refresh/session اعمال می‌شود. ۰ یعنی همان JWT_REFRESH_TTL.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="max-sess">حداکثر نشست همزمان</Label>
            <Input
              id="max-sess"
              type="number"
              min={0}
              max={100}
              dir="ltr"
              disabled={!canUpdate}
              value={form.maxConcurrentSessions}
              onChange={(e) =>
                patch(
                  "maxConcurrentSessions",
                  Math.max(0, Number(e.target.value) || 0),
                )
              }
            />
            <p className="text-xs text-muted-foreground">
              ۰ یعنی نامحدود. در صورت پر شدن، قدیمی‌ترین نشست باطل می‌شود.
            </p>
          </div>
          <div className="space-y-2 rounded-lg border bg-muted/40 p-3">
            <p className="text-sm font-medium">عمر توکن دسترسی</p>
            <p className="text-xs text-muted-foreground">
              {form.accessTokenTTLMinutes} دقیقه (فقط خواندنی — از{" "}
              <span dir="ltr">JWT_ACCESS_TTL</span>)
            </p>
          </div>
        </div>
      </Section>

      <Section
        icon={ShieldCheckIcon}
        title="سیاست احراز دومرحله‌ای"
        description="پرچم‌های الزام سازمانی ذخیره می‌شوند. تأیید OTP واقعی در فاز بعد است؛ فعلاً ترجیح کاربر در تب امنیت حساب ذخیره می‌شود."
      >
        <ToggleRow
          title="الزام ۲FA برای همه نقش‌ها"
          description="وقتی فعال باشد، همه کاربران به‌عنوان مشمول ۲FA علامت می‌خورند."
          checked={form.require2FAGlobal}
          disabled={!canUpdate}
          onCheckedChange={(v) => patch("require2FAGlobal", v)}
        />
        <div className="space-y-2">
          <p className="text-sm font-medium">الزام ۲FA برای نقش‌های خاص</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {ROLE_OPTIONS.map((role) => {
              const checked = form.require2FARoles.includes(role);
              return (
                <label
                  key={role}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm"
                >
                  <Checkbox
                    checked={checked}
                    disabled={!canUpdate || form.require2FAGlobal}
                    onCheckedChange={(v) =>
                      toggleRole(role, v === true)
                    }
                  />
                  {USER_ROLE_LABELS[role]}
                </label>
              );
            })}
          </div>
        </div>
      </Section>

      <Section
        icon={BellIcon}
        title="اعلان‌های امنیتی"
        description="در صورت نبود سرویس ایمیل، رویدادها فقط در لاگ سرور ثبت می‌شوند. ترجیح شخصی کاربر هم باید روشن باشد."
      >
        <ToggleRow
          title="اعلان ورود جدید"
          description="هنگام ورود موفق از دستگاه/نشست جدید."
          checked={form.notifyOnNewLogin}
          disabled={!canUpdate}
          onCheckedChange={(v) => patch("notifyOnNewLogin", v)}
        />
        <ToggleRow
          title="اعلان تغییر رمز"
          description="پس از تغییر موفق رمز عبور."
          checked={form.notifyOnPasswordChange}
          disabled={!canUpdate}
          onCheckedChange={(v) => patch("notifyOnPasswordChange", v)}
        />
      </Section>

      {canUpdate ? (
        <div className="flex justify-stretch sm:justify-end">
          <Button type="submit" disabled={saving} className="w-full sm:w-auto">
            {saving ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                در حال ذخیره…
              </>
            ) : (
              "ذخیره سیاست امنیتی"
            )}
          </Button>
        </div>
      ) : (
        <p className="text-center text-sm text-muted-foreground">
          فقط مجوز مشاهده دارید؛ برای ویرایش به SETTINGS.UPDATE نیاز است.
        </p>
      )}
    </form>
  );
}
