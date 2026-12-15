"use client";

/**
 * Agency identity settings form — dedicated brand profile editor (not key-value CRUD).
 */

import * as React from "react";
import {
  Building2Icon,
  CameraIcon,
  CheckIcon,
  GlobeIcon,
  Loader2Icon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
} from "lucide-react";
import { toast } from "sonner";

import { PermissionAction, PermissionModule, UserRole } from "@/constants";
import type { AgencyProfile } from "@/types";
import { useAgency } from "@/components/agency-provider";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import { AvatarCropDialog } from "@/modules/settings/avatar-crop-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { resolveMediaUrl } from "@/utils/media";
import { ApiError } from "@/services/http-client";
import {
  AGENCY_COLOR_PRESETS,
  applyAgencyBrandTokens,
} from "@/lib/brand-color";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import { cn } from "@/lib/utils";

const HEX_RE = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

function Field({
  id,
  label,
  children,
  hint,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function LogoPreview({
  src,
  label,
  cacheKey,
  onChange,
  disabled,
}: {
  src: string;
  label: string;
  cacheKey?: string;
  onChange: () => void;
  disabled?: boolean;
}) {
  const url = resolveMediaUrl(src, cacheKey) ?? src;
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center">
      <div className="relative size-14 shrink-0 overflow-hidden rounded-full ring-1 ring-border">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={label} className="size-full object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="truncate font-mono text-[11px] text-muted-foreground" dir="ltr">
          {src || "—"}
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full shrink-0 sm:w-auto"
        disabled={disabled}
        onClick={onChange}
      >
        <CameraIcon className="size-3.5" />
        تغییر
      </Button>
    </div>
  );
}

export function AgencyIdentityForm() {
  const { agency, loading, update, uploadLogo, uploadFavicon, refresh } =
    useAgency();
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const currentUser = useUserStore((s) => s.currentUser);
  const canUpdate = hasPermission(
    PermissionModule.SETTINGS,
    PermissionAction.UPDATE,
  );
  const canEditFavicon = currentUser?.role === UserRole.SUPER_ADMIN;

  const [form, setForm] = React.useState<AgencyProfile>(agency);
  const [saving, setSaving] = React.useState(false);
  const [cropVariant, setCropVariant] = React.useState<"light" | "dark" | null>(
    null,
  );
  const [cropFavicon, setCropFavicon] = React.useState(false);

  const savedPrimaryColorRef = React.useRef(agency.primaryColor);

  React.useEffect(() => {
    savedPrimaryColorRef.current = agency.primaryColor;
    setForm(agency);
  }, [agency]);

  React.useEffect(() => {
    const trimmed = form.primaryColor.trim();
    if (HEX_RE.test(trimmed)) {
      applyAgencyBrandTokens(trimmed, DEFAULT_AGENCY.primaryColor);
    }
  }, [form.primaryColor]);

  React.useEffect(() => {
    return () => {
      applyAgencyBrandTokens(
        savedPrimaryColorRef.current,
        DEFAULT_AGENCY.primaryColor,
      );
    };
  }, []);

  function setField<K extends keyof AgencyProfile>(key: K, value: AgencyProfile[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canUpdate) {
      toast.error("مجوز ویرایش تنظیمات را ندارید");
      return;
    }
    if (!form.name.trim()) {
      toast.error("نام آژانس الزامی است");
      return;
    }
    if (form.primaryColor && !HEX_RE.test(form.primaryColor.trim())) {
      toast.error("رنگ برند باید با فرمت hex باشد (مانند #480010)");
      return;
    }
    setSaving(true);
    try {
      await update({
        name: form.name.trim(),
        shortName: form.shortName.trim(),
        englishName: form.englishName.trim(),
        suffix: form.suffix.trim(),
        tagline: form.tagline.trim(),
        logoLightUrl: form.logoLightUrl.trim(),
        logoDarkUrl: form.logoDarkUrl.trim(),
        primaryColor: form.primaryColor.trim(),
        phone: form.phone.trim(),
        mobile: form.mobile.trim(),
        whatsapp: form.whatsapp.trim(),
        email: form.email.trim(),
        supportEmail: form.supportEmail.trim() || form.email.trim(),
        address: form.address.trim(),
        website: form.website.trim(),
        instagram: form.instagram.trim(),
        telegram: form.telegram.trim(),
        linkedin: form.linkedin.trim(),
        welcomeMessage: form.welcomeMessage.trim(),
      });
      toast.success("هویت آژانس ذخیره شد");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "ذخیره هویت آژانس ناموفق بود",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading && !agency.id) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" />
        در حال بارگذاری هویت آژانس…
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-4 sm:space-y-6">
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Building2Icon className="h-5 w-5 shrink-0 text-primary" />
          <h3 className="text-base font-semibold sm:text-lg">اطلاعات برند</h3>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="ag-name" label="نام آژانس (فارسی)">
            <Input
              id="ag-name"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              disabled={!canUpdate}
              required
            />
          </Field>
          <Field id="ag-short" label="نام کوتاه">
            <Input
              id="ag-short"
              value={form.shortName}
              onChange={(e) => setField("shortName", e.target.value)}
              disabled={!canUpdate}
            />
          </Field>
          <Field id="ag-en" label="نام انگلیسی (اختیاری)">
            <Input
              id="ag-en"
              value={form.englishName}
              onChange={(e) => setField("englishName", e.target.value)}
              disabled={!canUpdate}
              dir="ltr"
            />
          </Field>
          <Field id="ag-suffix" label="پسوند (مثلاً REAL ESTATE)">
            <Input
              id="ag-suffix"
              value={form.suffix}
              onChange={(e) => setField("suffix", e.target.value)}
              disabled={!canUpdate}
              dir="ltr"
            />
          </Field>
          <div className="sm:col-span-2">
            <Field id="ag-tagline" label="شعار / تگ‌لاین">
              <Input
                id="ag-tagline"
                value={form.tagline}
                onChange={(e) => setField("tagline", e.target.value)}
                disabled={!canUpdate}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field
              id="ag-color"
              label="طیف رنگی و رنگ اصلی برند"
              hint="پالت‌های آماده کل طیف روشن و تیره پنل را هماهنگ تنظیم می‌کنند؛ یا می‌توانید کد hex دلخواه وارد کنید (پیش‌نمایش زنده پیش از ذخیره)."
            >
              <div className="space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {AGENCY_COLOR_PRESETS.map((preset) => {
                    const isSelected =
                      form.primaryColor.trim().toLowerCase() ===
                      preset.primaryHex.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={isSelected}
                        disabled={!canUpdate}
                        onClick={() => setField("primaryColor", preset.primaryHex)}
                        className={cn(
                          "group flex items-start justify-between gap-3 rounded-xl border p-3 text-right transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
                          isSelected
                            ? "border-primary bg-accent/60 ring-1 ring-primary/30"
                            : "border-border bg-background hover:border-primary/40 hover:bg-muted/40",
                        )}
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <div
                            className="mt-0.5 flex shrink-0 items-center -space-x-1.5 space-x-reverse"
                            aria-hidden="true"
                          >
                            <span
                              className="size-6 rounded-full ring-2 ring-background shadow-xs"
                              style={{ backgroundColor: preset.primaryHex }}
                            />
                            <span
                              className="size-5 rounded-full ring-2 ring-background shadow-xs"
                              style={{ backgroundColor: preset.secondaryHex }}
                            />
                            <span
                              className="size-4 rounded-full border border-border ring-2 ring-background"
                              style={{ backgroundColor: preset.surfaceHex }}
                            />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-foreground">
                                {preset.name}
                              </span>
                              <span
                                className="font-mono text-[11px] text-muted-foreground"
                                dir="ltr"
                              >
                                {preset.primaryHex}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {preset.description}
                            </p>
                          </div>
                        </div>
                        <span
                          className={cn(
                            "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-transparent text-transparent",
                          )}
                          aria-hidden="true"
                        >
                          <CheckIcon className="size-3" />
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 sm:max-w-xs">
                  <input
                    type="color"
                    aria-label="انتخاب رنگ"
                    value={
                      /^#[0-9A-Fa-f]{6}$/.test(form.primaryColor.trim())
                        ? form.primaryColor.trim()
                        : "#480010"
                    }
                    disabled={!canUpdate}
                    onChange={(e) => setField("primaryColor", e.target.value)}
                    className="h-9 w-12 shrink-0 cursor-pointer rounded border bg-transparent p-1 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                  <Input
                    id="ag-color"
                    value={form.primaryColor}
                    onChange={(e) => setField("primaryColor", e.target.value)}
                    disabled={!canUpdate}
                    dir="ltr"
                    className="font-mono"
                  />
                </div>
              </div>
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field id="ag-welcome" label="پیام خوش‌آمد (صفحه ورود)">
              <Textarea
                id="ag-welcome"
                value={form.welcomeMessage}
                onChange={(e) => setField("welcomeMessage", e.target.value)}
                disabled={!canUpdate}
                rows={3}
              />
            </Field>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <CameraIcon className="h-5 w-5 shrink-0 text-primary" />
          <h3 className="text-base font-semibold sm:text-lg">لوگو</h3>
        </div>
        <div className="space-y-3">
          <LogoPreview
            src={form.logoLightUrl}
            label="لوگوی روشن (پس‌زمینه تیره)"
            cacheKey={form.updatedAt}
            disabled={!canUpdate}
            onChange={() => setCropVariant("light")}
          />
          <LogoPreview
            src={form.logoDarkUrl}
            label="لوگوی تیره (پس‌زمینه روشن)"
            cacheKey={form.updatedAt}
            disabled={!canUpdate}
            onChange={() => setCropVariant("dark")}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="ag-logo-light" label="آدرس لوگوی روشن (URL)">
              <Input
                id="ag-logo-light"
                value={form.logoLightUrl}
                onChange={(e) => setField("logoLightUrl", e.target.value)}
                disabled={!canUpdate}
                dir="ltr"
              />
            </Field>
            <Field id="ag-logo-dark" label="آدرس لوگوی تیره (URL)">
              <Input
                id="ag-logo-dark"
                value={form.logoDarkUrl}
                onChange={(e) => setField("logoDarkUrl", e.target.value)}
                disabled={!canUpdate}
                dir="ltr"
              />
            </Field>
          </div>
        </div>
      </div>

      {canEditFavicon ? (
        <div className="rounded-xl border bg-card p-4 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <CameraIcon className="h-5 w-5 shrink-0 text-primary" />
            <h3 className="text-base font-semibold sm:text-lg">فاوآیکون</h3>
          </div>
          <p className="mb-3 text-xs text-muted-foreground">
            فقط مدیر ارشد می‌تواند فاوآیکون را تنظیم کند. تصویر مربعی برش
            می‌خورد و با سایزهای استاندارد ۱۶×۱۶، ۳۲×۳۲ و ۱۸۰×۱۸۰ ذخیره می‌شود.
          </p>
          <LogoPreview
            src={form.faviconUrl || form.logoDarkUrl}
            label="فاوآیکون مرورگر (۳۲×۳۲) / اپل (۱۸۰×۱۸۰)"
            cacheKey={form.updatedAt}
            disabled={!canEditFavicon}
            onChange={() => setCropFavicon(true)}
          />
        </div>
      ) : null}

      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <PhoneIcon className="h-5 w-5 shrink-0 text-primary" />
          <h3 className="text-base font-semibold sm:text-lg">تماس</h3>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="ag-phone" label="تلفن">
            <div className="relative">
              <PhoneIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="ag-phone"
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                disabled={!canUpdate}
                className="pl-9"
                dir="ltr"
              />
            </div>
          </Field>
          <Field id="ag-mobile" label="موبایل">
            <Input
              id="ag-mobile"
              value={form.mobile}
              onChange={(e) => setField("mobile", e.target.value)}
              disabled={!canUpdate}
              dir="ltr"
            />
          </Field>
          <Field id="ag-wa" label="واتساپ">
            <Input
              id="ag-wa"
              value={form.whatsapp}
              onChange={(e) => setField("whatsapp", e.target.value)}
              disabled={!canUpdate}
              dir="ltr"
            />
          </Field>
          <Field id="ag-email" label="ایمیل">
            <div className="relative">
              <MailIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="ag-email"
                type="email"
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
                disabled={!canUpdate}
                className="pl-9"
                dir="ltr"
              />
            </div>
          </Field>
          <Field
            id="ag-support"
            label="ایمیل پشتیبانی"
            hint="در صورت خالی بودن، همان ایمیل تماس استفاده می‌شود."
          >
            <Input
              id="ag-support"
              type="email"
              value={form.supportEmail}
              onChange={(e) => setField("supportEmail", e.target.value)}
              disabled={!canUpdate}
              dir="ltr"
            />
          </Field>
          <div className="sm:col-span-2">
            <Field id="ag-address" label="آدرس">
              <div className="relative">
                <MapPinIcon className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Textarea
                  id="ag-address"
                  value={form.address}
                  onChange={(e) => setField("address", e.target.value)}
                  disabled={!canUpdate}
                  className="pl-9"
                  rows={2}
                />
              </div>
            </Field>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <GlobeIcon className="h-5 w-5 shrink-0 text-primary" />
          <h3 className="text-base font-semibold sm:text-lg">شبکه‌های اجتماعی</h3>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="ag-web" label="وب‌سایت">
            <Input
              id="ag-web"
              value={form.website}
              onChange={(e) => setField("website", e.target.value)}
              disabled={!canUpdate}
              dir="ltr"
              placeholder="https://"
            />
          </Field>
          <Field id="ag-ig" label="اینستاگرام">
            <Input
              id="ag-ig"
              value={form.instagram}
              onChange={(e) => setField("instagram", e.target.value)}
              disabled={!canUpdate}
              dir="ltr"
            />
          </Field>
          <Field id="ag-tg" label="تلگرام">
            <Input
              id="ag-tg"
              value={form.telegram}
              onChange={(e) => setField("telegram", e.target.value)}
              disabled={!canUpdate}
              dir="ltr"
            />
          </Field>
          <Field id="ag-li" label="لینکدین">
            <Input
              id="ag-li"
              value={form.linkedin}
              onChange={(e) => setField("linkedin", e.target.value)}
              disabled={!canUpdate}
              dir="ltr"
            />
          </Field>
        </div>
      </div>

      <div className={cn("flex w-full flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end")}>
        <Button
          type="button"
          variant="outline"
          className="w-full sm:w-auto"
          onClick={() => void refresh()}
          disabled={saving}
        >
          بازخوانی
        </Button>
        <Button type="submit" className="w-full sm:w-auto" disabled={!canUpdate || saving}>
          {saving ? (
            <>
              <Loader2Icon className="size-4 animate-spin" />
              در حال ذخیره…
            </>
          ) : (
            "ذخیره هویت آژانس"
          )}
        </Button>
      </div>

      {!canUpdate ? (
        <p className="text-center text-xs text-muted-foreground">
          فقط مشاهده — برای ویرایش به مجوز «به‌روزرسانی تنظیمات» نیاز دارید.
        </p>
      ) : null}

      <AvatarCropDialog
        open={cropVariant !== null}
        onOpenChange={(open) => {
          if (!open) setCropVariant(null);
        }}
        canRemove={false}
        onSave={async (blob) => {
          if (!cropVariant) return;
          await uploadLogo(blob, cropVariant, `logo-${cropVariant}.webp`);
          toast.success(
            cropVariant === "light"
              ? "لوگوی روشن به‌روزرسانی شد"
              : "لوگوی تیره به‌روزرسانی شد",
          );
          setCropVariant(null);
        }}
      />

      <AvatarCropDialog
        open={cropFavicon}
        onOpenChange={setCropFavicon}
        canRemove={false}
        title="برش فاوآیکون"
        description="لوگو را مربعی برش دهید؛ سرور آن را با سایزهای استاندارد فاوآیکون (۱۶، ۳۲ و ۱۸۰ پیکسل) ذخیره می‌کند."
        cropShape="rect"
        aspect={1}
        onSave={async (blob) => {
          await uploadFavicon(blob, "favicon.webp");
          toast.success("فاوآیکون به‌روزرسانی شد");
          setCropFavicon(false);
        }}
      />
    </form>
  );
}
