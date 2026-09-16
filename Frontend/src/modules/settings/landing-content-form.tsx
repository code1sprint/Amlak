"use client";

/**
 * Landing / site content CMS editor — structured forms per section.
 */

import * as React from "react";
import {
  CameraIcon,
  FileTextIcon,
  Loader2Icon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";

import { PermissionAction, PermissionModule } from "@/constants";
import type {
  LandingContent,
  LandingSectionHeading,
  LandingSectionVisibility,
  UpdateLandingInput,
} from "@/types";
import { useLandingContent } from "@/components/landing-content-provider";
import { usePermissionStore } from "@/store/permission-store";
import { AvatarCropDialog } from "@/modules/settings/avatar-crop-dialog";
import { FeaturedPropertyPicker } from "@/modules/settings/featured-property-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { ApiError } from "@/services/http-client";
import { DEFAULT_LANDING } from "@/lib/default-landing";
import { resolveMediaUrl } from "@/utils/media";

const VISIBILITY_LABELS: {
  key: keyof LandingSectionVisibility;
  label: string;
}[] = [
  { key: "hero", label: "هیرو" },
  { key: "trustedBy", label: "شرکای تجاری" },
  { key: "smartSearch", label: "جستجوی هوشمند" },
  { key: "featured", label: "املاک ویژه" },
  { key: "categories", label: "دسته‌بندی" },
  { key: "why", label: "چرا ما" },
  { key: "workflow", label: "فرایند خرید" },
  { key: "analytics", label: "آمار و اعداد" },
  { key: "testimonials", label: "نظرات مشتریان" },
  { key: "agents", label: "مشاوران" },
  { key: "mobile", label: "اپلیکیشن" },
  { key: "blog", label: "وبلاگ" },
  { key: "faq", label: "سؤالات متداول" },
  { key: "cta", label: "فراخوان اقدام" },
];

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function LinesEditor({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
}) {
  return (
    <Field label={label} hint="هر خط یک مورد">
      <Textarea
        rows={4}
        disabled={disabled}
        value={value.join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))}
        onBlur={(e) =>
          onChange(
            e.target.value
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
          )
        }
      />
    </Field>
  );
}

function SectionHeadingFields({
  value,
  onChange,
  disabled,
  showEyebrow = true,
}: {
  value: LandingSectionHeading;
  onChange: (next: LandingSectionHeading) => void;
  disabled?: boolean;
  showEyebrow?: boolean;
}) {
  return (
    <div className="space-y-3">
      {showEyebrow ? (
        <Field label="ابرو">
          <Input
            disabled={disabled}
            value={value.eyebrow}
            onChange={(e) => onChange({ ...value, eyebrow: e.target.value })}
          />
        </Field>
      ) : null}
      <Field label="عنوان" hint="متن کامل H2">
        <Input
          disabled={disabled}
          value={value.title}
          onChange={(e) => onChange({ ...value, title: e.target.value })}
        />
      </Field>
      <Field label="عنوان برجسته" hint="باید دقیقاً بخشی از عنوان باشد">
        <Input
          disabled={disabled}
          value={value.titleHighlight}
          onChange={(e) =>
            onChange({ ...value, titleHighlight: e.target.value })
          }
        />
      </Field>
      <Field label="توضیح">
        <Textarea
          rows={2}
          disabled={disabled}
          value={value.description}
          onChange={(e) =>
            onChange({ ...value, description: e.target.value })
          }
        />
      </Field>
    </div>
  );
}

function AgentAvatarEditor({
  avatar,
  name,
  disabled,
  onChange,
  onOpenCrop,
}: {
  avatar: string;
  name: string;
  disabled?: boolean;
  onChange: (url: string) => void;
  onOpenCrop: () => void;
}) {
  const preview = resolveMediaUrl(avatar) ?? avatar;
  return (
    <div className="space-y-2 sm:col-span-2">
      <Label>آواتار مشاور</Label>
      <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt={name || "آواتار مشاور"}
              className="size-full object-cover"
            />
          ) : (
            <span className="flex size-full items-center justify-center text-xs text-muted-foreground">
              بدون تصویر
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-medium">تصویر مربعی برش‌خورده</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={onOpenCrop}
          >
            <CameraIcon className="size-3.5" />
            {avatar ? "تغییر / برش" : "آپلود و برش"}
          </Button>
          {avatar ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive"
              disabled={disabled}
              onClick={() => onChange("")}
            >
              <Trash2Icon className="size-3.5" />
              حذف
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function HeroBackgroundEditor({
  url,
  disabled,
  onChange,
  onOpenCrop,
}: {
  url: string;
  disabled?: boolean;
  onChange: (next: string) => void;
  onOpenCrop: () => void;
}) {
  const preview = resolveMediaUrl(url) ?? url;
  return (
    <div className="space-y-2 sm:col-span-2">
      <Label>تصویر پس‌زمینه هیرو</Label>
      <div className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center">
        <div className="relative aspect-video w-full max-w-xs shrink-0 overflow-hidden rounded-lg bg-muted ring-1 ring-border">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="پیش‌نمایش پس‌زمینه هیرو"
              className="size-full object-cover"
            />
          ) : (
            <span className="flex size-full items-center justify-center text-xs text-muted-foreground">
              بدون تصویر
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm font-medium">نسبت ۱۶:۹ — برش و آپلود از دستگاه</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={onOpenCrop}
            >
              <CameraIcon className="size-3.5" />
              {url ? "تغییر / برش" : "آپلود و برش"}
            </Button>
            {url ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive"
                disabled={disabled}
                onClick={() => onChange("")}
              >
                <Trash2Icon className="size-3.5" />
                حذف
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LandingContentForm() {
  const { content, loading, update, refresh, uploadMedia } = useLandingContent();
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canUpdate = hasPermission(
    PermissionModule.SETTINGS,
    PermissionAction.UPDATE,
  );
  const [draft, setDraft] = React.useState<LandingContent>(DEFAULT_LANDING);
  const [saving, setSaving] = React.useState(false);
  const [cropAgentIdx, setCropAgentIdx] = React.useState<number | null>(null);
  const [cropHeroOpen, setCropHeroOpen] = React.useState(false);

  React.useEffect(() => {
    setDraft(structuredClone(content));
  }, [content]);

  function patch<K extends keyof LandingContent>(
    key: K,
    value: LandingContent[K],
  ) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!canUpdate) {
      toast.error("مجوز ویرایش تنظیمات را ندارید");
      return;
    }
    setSaving(true);
    try {
      const payload: UpdateLandingInput = {
        seo: draft.seo,
        navLinks: (draft.navLinks ?? []).filter(
          (l) => l.section !== "map" && l.href !== "#map",
        ),
        visibility: { ...draft.visibility, map: false },
        hero: draft.hero,
        trustedBy: draft.trustedBy,
        smartSearch: draft.smartSearch,
        featured: draft.featured,
        categories: draft.categories,
        why: draft.why,
        workflow: draft.workflow,
        analytics: draft.analytics,
        testimonials: draft.testimonials,
        agents: draft.agents,
        mobile: draft.mobile,
        blog: draft.blog,
        faq: draft.faq,
        cta: draft.cta,
        footer: draft.footer,
      };
      await update(payload);
      toast.success("محتوای سایت ذخیره شد");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "ذخیره ناموفق بود",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading && !draft.seo.title) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" />
        در حال بارگذاری محتوای سایت…
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="min-w-0 space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FileTextIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold">محتوای لندینگ</h3>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              ویرایش متن‌ها، املاک ویژه و نمایش بخش‌ها. هویت برند از تب
              «هویت آژانس».
            </p>
          </div>
        </div>
        <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => void refresh()}
            disabled={saving}
          >
            بازنشانی
          </Button>
          <Button
            type="submit"
            className="w-full sm:w-auto"
            disabled={!canUpdate || saving}
          >
            {saving ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                در حال ذخیره…
              </>
            ) : (
              "ذخیره تغییرات"
            )}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="visibility" className="w-full min-w-0">
        <div className="min-w-0 overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch] lg:overflow-visible">
          <TabsList className="inline-flex h-auto w-max max-w-none gap-1 p-1 lg:flex lg:w-full lg:flex-wrap lg:justify-start">
            <TabsTrigger
              value="visibility"
              className="flex-none px-3 py-2 text-xs whitespace-nowrap sm:text-sm lg:min-w-0 lg:flex-1"
            >
              نمایش
            </TabsTrigger>
            <TabsTrigger
              value="seo"
              className="flex-none px-3 py-2 text-xs whitespace-nowrap sm:text-sm lg:min-w-0 lg:flex-1"
            >
              سئو
            </TabsTrigger>
            <TabsTrigger
              value="hero"
              className="flex-none px-3 py-2 text-xs whitespace-nowrap sm:text-sm lg:min-w-0 lg:flex-1"
            >
              هیرو
            </TabsTrigger>
            <TabsTrigger
              value="featured"
              className="flex-none px-3 py-2 text-xs whitespace-nowrap sm:text-sm lg:min-w-0 lg:flex-1"
            >
              املاک ویژه
            </TabsTrigger>
            <TabsTrigger
              value="trusted"
              className="flex-none px-3 py-2 text-xs whitespace-nowrap sm:text-sm lg:min-w-0 lg:flex-1"
            >
              شرکا
            </TabsTrigger>
            <TabsTrigger
              value="sections"
              className="flex-none px-3 py-2 text-xs whitespace-nowrap sm:text-sm lg:min-w-0 lg:flex-1"
            >
              عناوین
            </TabsTrigger>
            <TabsTrigger
              value="faq"
              className="flex-none px-3 py-2 text-xs whitespace-nowrap sm:text-sm lg:min-w-0 lg:flex-1"
            >
              FAQ
            </TabsTrigger>
            <TabsTrigger
              value="agents"
              className="flex-none px-3 py-2 text-xs whitespace-nowrap sm:text-sm lg:min-w-0 lg:flex-1"
            >
              مشاوران
            </TabsTrigger>
            <TabsTrigger
              value="cta"
              className="flex-none px-3 py-2 text-xs whitespace-nowrap sm:text-sm lg:min-w-0 lg:flex-1"
            >
              CTA
            </TabsTrigger>
            <TabsTrigger
              value="footer"
              className="flex-none px-3 py-2 text-xs whitespace-nowrap sm:text-sm lg:min-w-0 lg:flex-1"
            >
              فوتر
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="visibility" className="space-y-3 pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {VISIBILITY_LABELS.map(({ key, label }) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-lg border px-3 py-2"
              >
                <span className="text-sm">{label}</span>
                <Switch
                  checked={draft.visibility[key]}
                  disabled={!canUpdate}
                  onCheckedChange={(checked) =>
                    patch("visibility", {
                      ...draft.visibility,
                      [key]: checked,
                    })
                  }
                />
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="seo" className="grid gap-4 pt-4 sm:grid-cols-2">
          <Field label="عنوان صفحه">
            <Input
              disabled={!canUpdate}
              value={draft.seo.title}
              onChange={(e) =>
                patch("seo", { ...draft.seo, title: e.target.value })
              }
            />
          </Field>
          <Field label="تصویر Open Graph (URL)">
            <Input
              dir="ltr"
              disabled={!canUpdate}
              value={draft.seo.ogImage}
              onChange={(e) =>
                patch("seo", { ...draft.seo, ogImage: e.target.value })
              }
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="توضیحات متا">
              <Textarea
                rows={3}
                disabled={!canUpdate}
                value={draft.seo.description}
                onChange={(e) =>
                  patch("seo", { ...draft.seo, description: e.target.value })
                }
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <LinesEditor
              label="کلمات کلیدی"
              disabled={!canUpdate}
              value={draft.seo.keywords}
              onChange={(keywords) =>
                patch("seo", { ...draft.seo, keywords })
              }
            />
          </div>
        </TabsContent>

        <TabsContent value="hero" className="grid gap-4 pt-4 sm:grid-cols-2">
          <Field label="ابرو">
            <Input
              disabled={!canUpdate}
              value={draft.hero.eyebrow}
              onChange={(e) =>
                patch("hero", { ...draft.hero, eyebrow: e.target.value })
              }
            />
          </Field>
          <Field label="برچسب اعتماد">
            <Input
              disabled={!canUpdate}
              value={draft.hero.trustLabel}
              onChange={(e) =>
                patch("hero", { ...draft.hero, trustLabel: e.target.value })
              }
            />
          </Field>
          <Field label="خط عنوان ۱">
            <Input
              disabled={!canUpdate}
              value={draft.hero.titleLine1}
              onChange={(e) =>
                patch("hero", { ...draft.hero, titleLine1: e.target.value })
              }
            />
          </Field>
          <Field label="عنوان برجسته">
            <Input
              disabled={!canUpdate}
              value={draft.hero.titleHighlight}
              onChange={(e) =>
                patch("hero", {
                  ...draft.hero,
                  titleHighlight: e.target.value,
                })
              }
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="زیرعنوان">
              <Textarea
                rows={3}
                disabled={!canUpdate}
                value={draft.hero.subtitle}
                onChange={(e) =>
                  patch("hero", { ...draft.hero, subtitle: e.target.value })
                }
              />
            </Field>
          </div>
          <HeroBackgroundEditor
            url={draft.hero.backgroundImage}
            disabled={!canUpdate}
            onChange={(backgroundImage) =>
              patch("hero", { ...draft.hero, backgroundImage })
            }
            onOpenCrop={() => setCropHeroOpen(true)}
          />
          <Field label="برچسب زنده">
            <Input
              disabled={!canUpdate}
              value={draft.hero.liveBadge}
              onChange={(e) =>
                patch("hero", { ...draft.hero, liveBadge: e.target.value })
              }
            />
          </Field>
          <Field label="عنوان بنر">
            <Input
              disabled={!canUpdate}
              value={draft.hero.bannerTitle}
              onChange={(e) =>
                patch("hero", { ...draft.hero, bannerTitle: e.target.value })
              }
            />
          </Field>
          <Field label="زیرعنوان بنر">
            <Input
              disabled={!canUpdate}
              value={draft.hero.bannerSubtitle}
              onChange={(e) =>
                patch("hero", {
                  ...draft.hero,
                  bannerSubtitle: e.target.value,
                })
              }
            />
          </Field>
          <div className="sm:col-span-2">
            <LinesEditor
              label="جستجوهای محبوب"
              disabled={!canUpdate}
              value={draft.hero.popularSearches}
              onChange={(popularSearches) =>
                patch("hero", { ...draft.hero, popularSearches })
              }
            />
          </div>
        </TabsContent>

        <TabsContent value="featured" className="space-y-4 pt-4">
          <SectionHeadingFields
            disabled={!canUpdate}
            value={{
              eyebrow: draft.featured.eyebrow,
              title: draft.featured.title,
              titleHighlight: draft.featured.titleHighlight,
              description: draft.featured.description,
            }}
            onChange={(heading) =>
              patch("featured", { ...draft.featured, ...heading })
            }
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="متن دکمه">
              <Input
                disabled={!canUpdate}
                value={draft.featured.ctaLabel}
                onChange={(e) =>
                  patch("featured", {
                    ...draft.featured,
                    ctaLabel: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="لینک دکمه">
              <Input
                dir="ltr"
                disabled={!canUpdate}
                value={draft.featured.ctaHref}
                onChange={(e) =>
                  patch("featured", {
                    ...draft.featured,
                    ctaHref: e.target.value,
                  })
                }
              />
            </Field>
          </div>
          <LinesEditor
            label="فیلترها (id|برچسب)"
            disabled={!canUpdate}
            value={(draft.featured.filters ?? []).map(
              (f) => `${f.id}|${f.label}`,
            )}
            onChange={(lines) =>
              patch("featured", {
                ...draft.featured,
                filters: lines
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .map((line) => {
                    const [id, ...rest] = line.split("|");
                    return {
                      id: (id ?? "all").trim(),
                      label: rest.join("|").trim() || (id ?? "").trim(),
                    };
                  }),
              })
            }
          />
          <FeaturedPropertyPicker
            disabled={!canUpdate}
            selectedIds={draft.featured.propertyIds ?? []}
            onChange={(propertyIds) =>
              patch("featured", {
                ...draft.featured,
                propertyIds,
                items: [],
              })
            }
          />
        </TabsContent>

        <TabsContent value="trusted" className="space-y-4 pt-4">
          <Field label="عنوان">
            <Input
              disabled={!canUpdate}
              value={draft.trustedBy.label}
              onChange={(e) =>
                patch("trustedBy", {
                  ...draft.trustedBy,
                  label: e.target.value,
                })
              }
            />
          </Field>
          <LinesEditor
            label="نام شرکا"
            disabled={!canUpdate}
            value={draft.trustedBy.partners}
            onChange={(partners) =>
              patch("trustedBy", { ...draft.trustedBy, partners })
            }
          />
        </TabsContent>

        <TabsContent value="sections" className="space-y-4 pt-4">
          {(
            [
              ["smartSearch", "جستجوی هوشمند"],
              ["featured", "املاک ویژه"],
              ["categories", "دسته‌بندی"],
              ["why", "چرا ما"],
              ["workflow", "فرایند"],
              ["analytics", "آمار"],
              ["testimonials", "نظرات"],
              ["agents", "مشاوران"],
              ["mobile", "اپ"],
              ["blog", "وبلاگ"],
              ["faq", "سؤالات متداول"],
              ["cta", "فراخوان اقدام"],
            ] as const
          ).map(([key, label]) => {
            const section = draft[key];
            return (
              <div key={key} className="space-y-3 rounded-lg border p-3">
                <p className="text-sm font-medium">{label}</p>
                <SectionHeadingFields
                  disabled={!canUpdate}
                  showEyebrow={key !== "cta"}
                  value={{
                    eyebrow: section.eyebrow ?? "",
                    title: section.title,
                    titleHighlight: section.titleHighlight,
                    description: section.description,
                  }}
                  onChange={(heading) =>
                    patch(key, {
                      ...section,
                      ...heading,
                    } as LandingContent[typeof key])
                  }
                />
              </div>
            );
          })}
        </TabsContent>

        <TabsContent value="faq" className="space-y-4 pt-4">
          <SectionHeadingFields
            disabled={!canUpdate}
            value={{
              eyebrow: draft.faq.eyebrow,
              title: draft.faq.title,
              titleHighlight: draft.faq.titleHighlight,
              description: draft.faq.description,
            }}
            onChange={(heading) => patch("faq", { ...draft.faq, ...heading })}
          />
          {draft.faq.items.map((item, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  سؤال {idx + 1}
                </span>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  disabled={!canUpdate || draft.faq.items.length <= 1}
                  onClick={() =>
                    patch("faq", {
                      ...draft.faq,
                      items: draft.faq.items.filter((_, i) => i !== idx),
                    })
                  }
                >
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>
              <Input
                disabled={!canUpdate}
                value={item.q}
                onChange={(e) => {
                  const items = [...draft.faq.items];
                  items[idx] = { ...item, q: e.target.value };
                  patch("faq", { ...draft.faq, items });
                }}
              />
              <Textarea
                rows={2}
                disabled={!canUpdate}
                value={item.a}
                onChange={(e) => {
                  const items = [...draft.faq.items];
                  items[idx] = { ...item, a: e.target.value };
                  patch("faq", { ...draft.faq, items });
                }}
              />
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canUpdate}
            onClick={() =>
              patch("faq", {
                ...draft.faq,
                items: [...draft.faq.items, { q: "", a: "" }],
              })
            }
          >
            <PlusIcon className="size-3.5" />
            افزودن سؤال
          </Button>
        </TabsContent>

        <TabsContent value="agents" className="space-y-4 pt-4">
          <SectionHeadingFields
            disabled={!canUpdate}
            value={{
              eyebrow: draft.agents.eyebrow,
              title: draft.agents.title,
              titleHighlight: draft.agents.titleHighlight,
              description: draft.agents.description,
            }}
            onChange={(heading) =>
              patch("agents", { ...draft.agents, ...heading })
            }
          />
          {draft.agents.items.map((agent, idx) => (
            <div
              key={agent.id || idx}
              className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2"
            >
              <Field label="نام">
                <Input
                  disabled={!canUpdate}
                  value={agent.name}
                  onChange={(e) => {
                    const items = [...draft.agents.items];
                    items[idx] = { ...agent, name: e.target.value };
                    patch("agents", { ...draft.agents, items });
                  }}
                />
              </Field>
              <Field label="سمت">
                <Input
                  disabled={!canUpdate}
                  value={agent.role}
                  onChange={(e) => {
                    const items = [...draft.agents.items];
                    items[idx] = { ...agent, role: e.target.value };
                    patch("agents", { ...draft.agents, items });
                  }}
                />
              </Field>
              <Field label="تخصص">
                <Input
                  disabled={!canUpdate}
                  value={agent.specialty}
                  onChange={(e) => {
                    const items = [...draft.agents.items];
                    items[idx] = { ...agent, specialty: e.target.value };
                    patch("agents", { ...draft.agents, items });
                  }}
                />
              </Field>
              <AgentAvatarEditor
                avatar={agent.avatar}
                name={agent.name}
                disabled={!canUpdate}
                onOpenCrop={() => setCropAgentIdx(idx)}
                onChange={(url) => {
                  const items = [...draft.agents.items];
                  items[idx] = { ...agent, avatar: url };
                  patch("agents", { ...draft.agents, items });
                }}
              />
            </div>
          ))}
        </TabsContent>

        <TabsContent value="cta" className="grid gap-4 pt-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <SectionHeadingFields
              showEyebrow={false}
              disabled={!canUpdate}
              value={{
                eyebrow: draft.cta.eyebrow,
                title: draft.cta.title,
                titleHighlight: draft.cta.titleHighlight,
                description: draft.cta.description,
              }}
              onChange={(heading) => patch("cta", { ...draft.cta, ...heading })}
            />
          </div>
          <Field label="دکمه اصلی">
            <Input
              disabled={!canUpdate}
              value={draft.cta.primaryLabel}
              onChange={(e) =>
                patch("cta", { ...draft.cta, primaryLabel: e.target.value })
              }
            />
          </Field>
          <Field label="دکمه ثانویه">
            <Input
              disabled={!canUpdate}
              value={draft.cta.secondaryLabel}
              onChange={(e) =>
                patch("cta", {
                  ...draft.cta,
                  secondaryLabel: e.target.value,
                })
              }
            />
          </Field>
        </TabsContent>

        <TabsContent value="footer" className="space-y-4 pt-4">
          <Field
            label="متن تکمیلی کنار تگ‌لاین"
            hint="تماس و لوگو از هویت آژانس خوانده می‌شود"
          >
            <Textarea
              rows={2}
              disabled={!canUpdate}
              value={draft.footer.extraBlurb}
              onChange={(e) =>
                patch("footer", {
                  ...draft.footer,
                  extraBlurb: e.target.value,
                })
              }
            />
          </Field>
          <Field label="کپی‌رایت">
            <Input
              disabled={!canUpdate}
              value={draft.footer.copyright}
              onChange={(e) =>
                patch("footer", {
                  ...draft.footer,
                  copyright: e.target.value,
                })
              }
            />
          </Field>
          {draft.footer.columns.map((col, ci) => (
            <div key={ci} className="space-y-2 rounded-lg border p-3">
              <Field label={`ستون ${ci + 1}`}>
                <Input
                  disabled={!canUpdate}
                  value={col.title}
                  onChange={(e) => {
                    const columns = [...draft.footer.columns];
                    columns[ci] = { ...col, title: e.target.value };
                    patch("footer", { ...draft.footer, columns });
                  }}
                />
              </Field>
              <LinesEditor
                label="لینک‌ها (برچسب | href در هر خط)"
                disabled={!canUpdate}
                value={col.links.map((l) => `${l.label} | ${l.href}`)}
                onChange={(lines) => {
                  const columns = [...draft.footer.columns];
                  columns[ci] = {
                    ...col,
                    links: lines
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .map((line) => {
                        const [label, ...rest] = line.split("|");
                        return {
                          label: (label ?? "").trim(),
                          href: rest.join("|").trim() || "#",
                        };
                      }),
                  };
                  patch("footer", { ...draft.footer, columns });
                }}
              />
            </div>
          ))}
        </TabsContent>
      </Tabs>

      <AvatarCropDialog
        open={cropAgentIdx !== null}
        onOpenChange={(open) => {
          if (!open) setCropAgentIdx(null);
        }}
        title="برش تصویر مشاور"
        description="تصویر را جابه‌جا و بزرگ/کوچک کنید تا قاب مربعی آواتار درست قرار بگیرد."
        removeLabel="حذف تصویر"
        canRemove={
          cropAgentIdx !== null &&
          Boolean(draft.agents.items[cropAgentIdx]?.avatar)
        }
        onSave={async (blob) => {
          if (cropAgentIdx === null) return;
          const idx = cropAgentIdx;
          const { url } = await uploadMedia(
            blob,
            "agent",
            `agent-${draft.agents.items[idx]?.id || idx}.webp`,
            draft.agents.items[idx]?.id || `agent-${idx}`,
          );
          setDraft((prev) => {
            const items = [...prev.agents.items];
            if (!items[idx]) return prev;
            items[idx] = { ...items[idx], avatar: url };
            return { ...prev, agents: { ...prev.agents, items } };
          });
          toast.success("آواتار مشاور آپلود شد — ذخیره تغییرات را فراموش نکنید");
        }}
        onRemove={async () => {
          if (cropAgentIdx === null) return;
          const idx = cropAgentIdx;
          setDraft((prev) => {
            const items = [...prev.agents.items];
            if (!items[idx]) return prev;
            items[idx] = { ...items[idx], avatar: "" };
            return { ...prev, agents: { ...prev.agents, items } };
          });
          toast.success("آواتار حذف شد — ذخیره تغییرات را فراموش نکنید");
        }}
      />

      <AvatarCropDialog
        open={cropHeroOpen}
        onOpenChange={setCropHeroOpen}
        title="برش تصویر پس‌زمینه هیرو"
        description="تصویر را جابه‌جا و بزرگ/کوچک کنید تا در قاب ۱۶:۹ هیرو درست قرار بگیرد."
        removeLabel="حذف تصویر"
        aspect={16 / 9}
        cropShape="rect"
        contentClassName="sm:max-w-xl"
        canRemove={Boolean(draft.hero.backgroundImage)}
        onSave={async (blob) => {
          const { url } = await uploadMedia(
            blob,
            "hero",
            "hero-background.webp",
            "background",
          );
          setDraft((prev) => ({
            ...prev,
            hero: { ...prev.hero, backgroundImage: url },
          }));
          toast.success(
            "تصویر هیرو آپلود شد — ذخیره تغییرات را فراموش نکنید",
          );
        }}
        onRemove={async () => {
          setDraft((prev) => ({
            ...prev,
            hero: { ...prev.hero, backgroundImage: "" },
          }));
          toast.success("تصویر هیرو حذف شد — ذخیره تغییرات را فراموش نکنید");
        }}
      />

    </form>
  );
}
