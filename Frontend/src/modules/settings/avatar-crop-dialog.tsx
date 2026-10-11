"use client";

/**
 * Avatar crop dialog — pick image, zoom/pan crop, export optimized WebP, upload.
 */

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import * as React from "react";
import Cropper, { type Area } from "react-easy-crop";
import { ImagePlusIcon, Trash2Icon, ZoomInIcon, ZoomOutIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  IMAGE_ACCEPT_ATTR,
  IMAGE_MAX_INPUT_BYTES,
  IMAGE_OUTPUT_MIME,
  IMAGE_QUALITY,
  compressImageToWebP,
  persianErrorMessage,
  validateImageFile,
} from "@/lib/image";

async function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (e) => reject(e));
    image.crossOrigin = "anonymous";
    image.src = url;
  });
}

async function getCroppedBlob(
  imageSrc: string,
  pixelCrop: Area,
  mime = IMAGE_OUTPUT_MIME,
  quality = IMAGE_QUALITY,
): Promise<Blob> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const width = Math.max(1, Math.round(pixelCrop.width));
  const height = Math.max(1, Math.round(pixelCrop.height));
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    width,
    height,
  );

  const tryBlob = (type: string, q: number) =>
    new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), type, q);
    });

  let blob = await tryBlob(mime, quality);
  if (!blob || !blob.type.startsWith("image/")) {
    blob = await tryBlob("image/jpeg", quality);
  }
  if (!blob) {
    throw new Error("Failed to export image");
  }
  return blob;
}

export interface AvatarCropDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (blob: Blob) => Promise<void>;
  onRemove?: () => Promise<void>;
  canRemove?: boolean;
  title?: string;
  description?: string;
  removeLabel?: string;
  aspect?: number;
  cropShape?: "rect" | "round";
  contentClassName?: string;
}

export function AvatarCropDialog({
  open,
  onOpenChange,
  onSave,
  onRemove,
  canRemove = false,
  title = "برش تصویر پروفایل",
  description = "تصویر را جابه‌جا و بزرگ/کوچک کنید تا قاب مربعی درست قرار بگیرد.",
  removeLabel = "حذف آواتار",
  aspect = 1,
  cropShape = "round",
  contentClassName = "sm:max-w-md",
}: AvatarCropDialogProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [imageSrc, setImageSrc] = React.useState<string | null>(null);
  const [crop, setCrop] = React.useState({ x: 0, y: 0 });
  const [zoom, setZoom] = React.useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = React.useState<Area | null>(
    null,
  );
  const [saving, setSaving] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);

  React.useEffect(() => {
    if (open) return;
    setImageSrc((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setSaving(false);
    setRemoving(false);
  }, [open]);

  function handleFile(file: File | undefined) {
    if (!file) return;
    try {
      validateImageFile(file);
    } catch (err) {
      toast.error(persianErrorMessage(err));
      return;
    }
    if (imageSrc) URL.revokeObjectURL(imageSrc);
    setImageSrc(URL.createObjectURL(file));
    setZoom(1);
    setCrop({ x: 0, y: 0 });
  }

  async function handleSave() {
    if (!imageSrc || !croppedAreaPixels) {
      toast.error("ابتدا یک تصویر انتخاب کنید");
      return;
    }
    setSaving(true);
    try {
      const cropped = await getCroppedBlob(imageSrc, croppedAreaPixels);
      // Re-run through shared compressor for consistent WebP + size limits.
      const optimized = await compressImageToWebP(cropped);
      await onSave(optimized.file);
      URL.revokeObjectURL(optimized.previewUrl);
      onOpenChange(false);
    } catch (err) {
      toast.error(persianErrorMessage(err) || "ذخیره تصویر ناموفق بود");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    if (!onRemove) return;
    setRemoving(true);
    try {
      await onRemove();
      onOpenChange(false);
    } catch {
      toast.error("حذف تصویر ناموفق بود");
    } finally {
      setRemoving(false);
    }
  }

  const maxMb = Math.round(IMAGE_MAX_INPUT_BYTES / (1024 * 1024));

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent
        className={contentClassName}
        showCloseButton={!saving && !removing}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{description}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_ACCEPT_ATTR}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {imageSrc ? (
          <div className="space-y-4">
            <div
              className={
                aspect >= 1.4
                  ? "relative aspect-video w-full overflow-hidden rounded-lg bg-muted"
                  : "relative h-72 w-full overflow-hidden rounded-lg bg-muted"
              }
            >
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                cropShape={cropShape}
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => setCroppedAreaPixels(pixels)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="avatar-zoom" className="flex items-center gap-1.5">
                  <ZoomOutIcon className="size-3.5 text-muted-foreground" />
                  بزرگ‌نمایی
                  <ZoomInIcon className="size-3.5 text-muted-foreground" />
                </Label>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {zoom.toFixed(1)}×
                </span>
              </div>
              <input
                id="avatar-zoom"
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => inputRef.current?.click()}
              disabled={saving}
            >
              <ImagePlusIcon className="size-4" />
              انتخاب تصویر دیگر
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-48 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/40 text-sm text-muted-foreground transition-colors hover:bg-muted/70"
          >
            <ImagePlusIcon className="size-8 opacity-70" />
            انتخاب تصویر از دستگاه (حداکثر {maxMb}MB)
          </button>
        )}

        <ResponsiveDialogFooter className="gap-2 sm:justify-between">
          <div className="flex flex-1 gap-2">
            {canRemove && onRemove ? (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive"
                disabled={saving || removing}
                onClick={() => void handleRemove()}
              >
                <Trash2Icon className="size-4" />
                {removing ? "در حال حذف..." : removeLabel}
              </Button>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving || removing}
              onClick={() => onOpenChange(false)}
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={!imageSrc || saving || removing}
              onClick={() => void handleSave()}
            >
              {saving ? "در حال آماده‌سازی و آپلود..." : "ذخیره"}
            </Button>
          </div>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
