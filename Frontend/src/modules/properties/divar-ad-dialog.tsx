"use client";

import * as React from "react";
import { CopyIcon } from "lucide-react";
import { toast } from "sonner";

import type { Property } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { buildDivarAdText } from "./divar-ad-text";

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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle>کپی آگهی دیوار</DialogTitle>
          <DialogDescription>
            عنوان و متن را در فیلدهای دیوار بچسبانید. شماره مالک و یادداشت
            خصوصی در این متن نیست.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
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
        </div>

        <DialogFooter>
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
