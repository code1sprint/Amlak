"use client";

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import * as React from "react";
import { CopyIcon } from "lucide-react";
import { toast } from "sonner";

import type { Property } from "@/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { buildDivarAdText } from "./divar-ad-text";
import { FeatureGate } from "@/components/auth/feature-gate";

export interface DivarAdDialogProps {
  property: Property | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

async function copyText(label: string, text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} کپی شد`);
  } catch {
    toast.error("کپی انجام نشد. دسترسی کلیپ‌بورد را بررسی کنید.");
  }
}

export function DivarAdDialog({
  property,
  open,
  onOpenChange,
}: DivarAdDialogProps) {
  const generated = React.useMemo(
    () => (property ? buildDivarAdText(property) : null),
    [property],
  );
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");

  React.useEffect(() => {
    if (!open || !generated) return;
    setTitle(generated.title);
    setBody(generated.body);
  }, [open, generated]);

  const full = `${title.trim()}\n\n${body.trim()}`.trim();

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="sm:max-w-lg" dir="rtl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>کپی آگهی دیوار</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            عنوان و متن را در فیلدهای دیوار بچسبانید. شماره مالک و یادداشت
            خصوصی در این متن نیست.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <div className="max-h-[min(64dvh,calc(100dvh-12rem))] space-y-3 overflow-y-auto pe-1">
          <FeatureGate
            feature="divar_publish"
            requiredPlan="enterprise"
            title="انتشار و آماده‌سازی آگهی دیوار"
          >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-medium" htmlFor="divar-ad-title">
                عنوان
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!title.trim()}
                onClick={() => void copyText("عنوان", title.trim())}
              >
                <CopyIcon />
                کپی عنوان
              </Button>
            </div>
            <Textarea
              id="divar-ad-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              rows={2}
              className="min-h-14 resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-medium" htmlFor="divar-ad-body">
                متن آگهی
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!body.trim()}
                onClick={() => void copyText("متن آگهی", body.trim())}
              >
                <CopyIcon />
                کپی متن
              </Button>
            </div>
            <Textarea
              id="divar-ad-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={10}
              className="min-h-40 resize-y font-mono text-sm"
            />
          </div>
          </FeatureGate>
        </div>

        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            بستن
          </Button>
          <Button
            type="button"
            disabled={!full}
            onClick={() => void copyText("آگهی دیوار", full)}
          >
            <CopyIcon />
            کپی همه
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
