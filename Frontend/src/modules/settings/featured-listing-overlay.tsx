"use client";

/**
 * Landing-only fields for a featured CRM file.
 * Empty inputs keep the automatic privacy defaults.
 */

import * as React from "react";

import type { LandingFeaturedOverlay, Property } from "@/types";
import { DealType } from "@/types";
import {
  crmExactPlace,
  defaultPublicPlace,
  defaultPublicPrice,
  defaultPublicTitle,
  formatExactToman,
  hasOverlay,
  roundPublicArea,
} from "@/lib/landing-public-overlay";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

function OptionalNumberInput({
  value,
  onChange,
  placeholder,
  disabled,
}: {
  value: number | undefined;
  onChange: (next: number | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <Input
      inputMode="numeric"
      disabled={disabled}
      value={value == null ? "" : String(value)}
      placeholder={placeholder}
      onChange={(e) => {
        const raw = e.target.value.trim().replace(/[۰-۹]/g, (d) =>
          String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)),
        );
        if (!raw) {
          onChange(undefined);
          return;
        }
        const n = Number(raw);
        if (Number.isFinite(n)) onChange(n);
      }}
    />
  );
}

export function FeaturedListingOverlayEditor({
  property,
  overlay,
  onChange,
  disabled,
  switchId = "hide-landing-image",
}: {
  property?: Property;
  overlay: LandingFeaturedOverlay;
  onChange: (next: LandingFeaturedOverlay) => void;
  disabled?: boolean;
  switchId?: string;
}) {
  const defaults = React.useMemo(() => {
    if (!property) {
      return {
        title: "پس از بارگذاری فایل پر می‌شود",
        place: "",
        price: "",
        subPrice: "",
        area: "",
        rooms: "",
        crmTitle: "—",
        crmPlace: "—",
        crmPrice: "—",
        crmArea: "—",
        crmRooms: "—",
        crmConsultant: "—",
      };
    }
    const price = defaultPublicPrice(property);
    const rentLine =
      property.dealType === DealType.RENT
        ? [
            property.rent ? `اجاره ${formatExactToman(property.rent)}` : null,
            property.mortgage ? `رهن ${formatExactToman(property.mortgage)}` : null,
          ]
            .filter(Boolean)
            .join(" · ") || "—"
        : formatExactToman(property.price);
    return {
      title: defaultPublicTitle(property),
      place: defaultPublicPlace(property),
      price: price.price,
      subPrice: price.subPrice,
      area: String(roundPublicArea(property.area || 0)),
      rooms: String(property.rooms ?? 0),
      crmTitle: property.title || "—",
      crmPlace: crmExactPlace(property),
      crmPrice: rentLine,
      crmArea: property.area ? `${property.area} متر` : "—",
      crmRooms: property.rooms != null ? String(property.rooms) : "—",
      crmConsultant: property.consultantName || "—",
    };
  }, [property]);

  function patch(partial: LandingFeaturedOverlay) {
    onChange({ ...overlay, ...partial });
  }

  return (
    <div className="space-y-3 rounded-md border bg-background p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          خالی بگذارید تا نسخهٔ امن خودکار در سایت بیاید. این تغییر روی فایل
          CRM اثر ندارد.
        </p>
        {hasOverlay(overlay) ? (
          <Badge variant="secondary" className="text-[10px]">
            نمایش سایت ≠ فایل واقعی
          </Badge>
        ) : (
          <Badge variant="outline" className="text-[10px]">
            نسخهٔ امن خودکار
          </Badge>
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-2 rounded-md bg-muted/40 p-3 text-xs">
          <p className="font-medium text-foreground">فایل واقعی (فقط مدیر)</p>
          <Fact label="عنوان" value={defaults.crmTitle} />
          <Fact label="آدرس" value={defaults.crmPlace} />
          <Fact label="قیمت" value={defaults.crmPrice} />
          <Fact label="متراژ" value={defaults.crmArea} />
          <Fact label="خواب" value={defaults.crmRooms} />
          <Fact label="مشاور" value={defaults.crmConsultant} />
        </div>

        <div className="space-y-3">
          <p className="text-xs font-medium">نمایش در سایت</p>
          <Field label="عنوان عمومی">
            <Input
              disabled={disabled}
              value={overlay.title ?? ""}
              placeholder={defaults.title}
              onChange={(e) => patch({ title: e.target.value })}
            />
          </Field>
          <Field label="مشاور نمایشی">
            <Input
              disabled={disabled}
              value={overlay.consultantName ?? ""}
              placeholder={property?.consultantName ? `پیش‌فرض: ${property.consultantName}` : "خالی = نام مشاور فایل"}
              onChange={(e) => patch({ consultantName: e.target.value })}
            />
          </Field>
          <Field label="موقعیت (محله / شهر)">
            <Input
              disabled={disabled}
              value={overlay.place ?? ""}
              placeholder={defaults.place}
              onChange={(e) => patch({ place: e.target.value })}
            />
          </Field>
          <Field label="متن قیمت">
            <Input
              disabled={disabled}
              value={overlay.priceDisplay ?? ""}
              placeholder={defaults.price}
              onChange={(e) => patch({ priceDisplay: e.target.value })}
            />
          </Field>
          <Field label="قیمت فرعی (مثلاً رهن)">
            <Input
              disabled={disabled}
              value={overlay.subPrice ?? ""}
              placeholder={defaults.subPrice || "خالی = پیش‌فرض امن"}
              onChange={(e) => patch({ subPrice: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="متراژ سایت">
              <OptionalNumberInput
                disabled={disabled}
                value={overlay.area}
                placeholder={defaults.area}
                onChange={(area) => patch({ area })}
              />
            </Field>
            <Field label="خواب سایت">
              <OptionalNumberInput
                disabled={disabled}
                value={overlay.rooms}
                placeholder={defaults.rooms}
                onChange={(rooms) => patch({ rooms })}
              />
            </Field>
          </div>
          <Field label="قیمت فیلتر (عدد)">
            <OptionalNumberInput
              disabled={disabled}
              value={overlay.priceValue}
              placeholder="خالی = قیمت گردشده"
              onChange={(priceValue) => patch({ priceValue })}
            />
          </Field>
          <Field label="آدرس عکس جایگزین">
            <Input
              dir="ltr"
              disabled={disabled || overlay.hideImages}
              value={overlay.image ?? ""}
              placeholder="خالی = کاور فایل + بقیهٔ گالری"
              onChange={(e) => patch({ image: e.target.value })}
            />
          </Field>
          <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
            <Label htmlFor={switchId} className="text-xs">
              بدون عکس در سایت
            </Label>
            <Switch
              id={switchId}
              disabled={disabled}
              checked={Boolean(overlay.hideImages)}
              onCheckedChange={(hideImages) => patch({ hideImages })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <p className="leading-5">
      <span className="text-muted-foreground">{label}: </span>
      <span className="break-words text-foreground">{value}</span>
    </p>
  );
}
