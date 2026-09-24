"use client";

/**
 * AMLAK CRM — Property Image Upload
 * ---------------------------------
 * Drag-and-drop image picker. Every file is validated, resized, compressed,
 * and converted to WebP in the browser before preview/upload.
 */

import * as React from "react";
import { ImageIcon, StarIcon, UploadCloudIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  IMAGE_ACCEPT_ATTR,
  IMAGE_MAX_COUNT,
  IMAGE_MAX_INPUT_BYTES,
  compressImagesToWebP,
  revokePreviewUrl,
  validateImageCount,
  ImageValidationError,
} from "@/lib/image";
import { cn } from "@/lib/utils";
import { resolveMediaUrl } from "@/utils/media";

/** A single selected/uploaded image with enough metadata for archiving. */
export interface PropertyImage {
  /** Source URL — blob/data URL (new) or remote URL (existing). */
  url: string;
  /** Display / archive file name. */
  name: string;
  /** File size in bytes (0 for remote/unknown). */
  size: number;
  /** Short file-type token, e.g. "webp". */
  fileType: string;
  /** True when the image was added during the current editing session. */
  isNew?: boolean;
  /** Optimized WebP File for API upload (only for newly picked images). */
  file?: File;
}

export interface PropertyImageUploadProps {
  images: PropertyImage[];
  onChange: (images: PropertyImage[]) => void;
  disabled?: boolean;
  max?: number;
  className?: string;
  /** Index of the image used as listing / card preview. */
  coverIndex?: number;
  onCoverIndexChange?: (index: number) => void;
}

function nameFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const last = u.pathname.split("/").filter(Boolean).pop();
    return last ? decodeURIComponent(last) : "image";
  } catch {
    return "image";
  }
}

export function PropertyImageUpload({
  images,
  onChange,
  disabled = false,
  max = IMAGE_MAX_COUNT,
  className,
  coverIndex = 0,
  onCoverIndexChange,
}: PropertyImageUploadProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [reading, setReading] = React.useState(false);
  const [statusText, setStatusText] = React.useState<string | null>(null);

  const remaining = Math.max(0, max - images.length);

  const ingest = React.useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      if (remaining <= 0) {
        toast.error(`حداکثر ${max} تصویر قابل افزودن است.`);
        return;
      }

      try {
        validateImageCount(images.length, Math.min(files.length, remaining), max);
      } catch (err) {
        if (err instanceof ImageValidationError) {
          toast.error(err.message);
          return;
        }
      }

      const slice = files.slice(0, remaining);
      setReading(true);
      setStatusText("در حال آماده‌سازی تصاویر...");
      try {
        const { ok, failed } = await compressImagesToWebP(slice, {
          onFileProgress: (index, total) => {
            setStatusText(`در حال آماده‌سازی ${index} از ${total}...`);
          },
        });

        if (ok.length > 0) {
          const next: PropertyImage[] = ok.map((item) => ({
            url: item.previewUrl,
            name: item.file.name,
            size: item.file.size,
            fileType: "webp",
            isNew: true,
            file: item.file,
          }));
          onChange([...images, ...next]);
        }

        for (const f of failed) {
          toast.error(`${f.name}: ${f.message}`);
        }
        if (ok.length > 0 && files.length > slice.length) {
          toast.info(`تنها ${slice.length} تصویر اول اضافه شد (سقف ${max} تصویر).`);
        }
        if (ok.length === 0 && failed.length === 0) {
          toast.error("هیچ تصویر معتبری انتخاب نشد.");
        }
      } catch {
        toast.error("خواندن تصویر ناموفق بود. دوباره تلاش کنید.");
      } finally {
        setReading(false);
        setStatusText(null);
      }
    },
    [images, onChange, max, remaining],
  );

  const openPicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) void ingest(e.target.files);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (disabled) return;
    if (e.dataTransfer.files?.length) void ingest(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const removeAt = (index: number) => {
    if (disabled) return;
    const target = images[index];
    if (target?.isNew) revokePreviewUrl(target.url);
    onChange(images.filter((_, i) => i !== index));
  };

  const maxMb = Math.round(IMAGE_MAX_INPUT_BYTES / (1024 * 1024));

  return (
    <div className={cn("space-y-3", className)}>
      <div
        role="button"
        tabIndex={0}
        aria-disabled={disabled || remaining <= 0}
        aria-label="افزودن تصویر ملک"
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPicker();
          }
        }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border/70 bg-muted/30 px-4 py-6 text-center transition",
          "hover:border-primary/60 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          (disabled || remaining <= 0) && "pointer-events-none opacity-60",
          dragging && "border-primary bg-primary/5",
        )}
      >
        <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          {reading ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          ) : (
            <UploadCloudIcon className="size-5" />
          )}
        </div>
        <div className="space-y-0.5">
          <p className="text-sm font-medium">
            {statusText ?? (reading ? "در حال آماده‌سازی تصاویر…" : "تصاویر را اینجا رها کنید")}
          </p>
          <p className="text-xs text-muted-foreground">
            یا کلیک کنید — تا {max} تصویر WebP (حداکثر {maxMb} مگابایت هر کدام)
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_ACCEPT_ATTR}
          multiple
          className="hidden"
          onChange={handleInputChange}
          disabled={disabled || remaining <= 0}
        />
      </div>

      {images.length > 0 ? (
        <div className="space-y-2">
          {onCoverIndexChange ? (
            <p className="text-xs text-muted-foreground">
              روی ستاره بزنید تا همان تصویر به‌عنوان پیش‌نمایش انتخاب شود.
            </p>
          ) : null}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {images.map((image, index) => {
              const isCover =
                Boolean(onCoverIndexChange) && Number(coverIndex) === index;
              return (
                <div
                  key={`${image.url}-${index}`}
                  className={cn(
                    "group relative aspect-square overflow-hidden rounded-lg border bg-muted",
                    isCover
                      ? "border-primary ring-2 ring-primary/40"
                      : "border-border/60",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveMediaUrl(image.url) ?? image.url}
                    alt={image.name}
                    className="size-full object-cover"
                    loading="lazy"
                  />
                  {onCoverIndexChange ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon-sm"
                      disabled={disabled}
                      onClick={() => onCoverIndexChange(index)}
                      className={cn(
                        "absolute left-1 top-1 size-6 shadow-sm",
                        isCover
                          ? "bg-warning text-warning-foreground hover:bg-warning"
                          : "bg-black/50 text-white hover:bg-black/70",
                      )}
                      aria-label={
                        isCover
                          ? `پیش‌نمایش فعلی: ${image.name}`
                          : `انتخاب ${image.name} به‌عنوان پیش‌نمایش`
                      }
                      aria-pressed={isCover}
                    >
                      <StarIcon className="size-3" />
                    </Button>
                  ) : null}
                  {!disabled ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon-sm"
                      onClick={() => removeAt(index)}
                      className="absolute right-1 top-1 size-6 opacity-0 shadow-sm transition group-hover:opacity-100"
                      aria-label={`حذف تصویر ${image.name}`}
                    >
                      <XIcon className="size-3" />
                    </Button>
                  ) : null}
                  {isCover ? (
                    <span className="absolute bottom-1 right-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                      پیش‌نمایش
                    </span>
                  ) : null}
                  {image.isNew && !isCover ? (
                    <span className="absolute bottom-1 left-1 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      جدید
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-border/40 py-3 text-xs text-muted-foreground">
          <ImageIcon className="size-3.5" />
          هنوز تصویری اضافه نشده است.
        </div>
      )}
    </div>
  );
}

/**
 * Normalize an array of plain URL strings into the richer PropertyImage shape.
 */
export function urlsToPropertyImages(urls: string[]): PropertyImage[] {
  return urls.map((url) => {
    const ext = nameFromUrl(url).split(".").pop();
    return {
      url,
      name: nameFromUrl(url),
      size: 0,
      fileType: ext && /^[a-z0-9]{2,4}$/i.test(ext) ? ext : "webp",
      isNew: false,
    };
  });
}
