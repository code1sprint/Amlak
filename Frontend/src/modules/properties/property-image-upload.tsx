"use client";

/**
 * AMLAK CRM — Property Image Upload
 * ---------------------------------
 * A controlled, drag-and-drop image picker used inside the property create/edit
 * form. Each picked file is read into a data URL so it can be previewed inline
 * and stored alongside the property. The component reports rich metadata
 * (url, name, size, fileType) so the parent can also persist the images into
 * the document archive.
 *
 * SSR-safe: all File APIs are only touched inside event handlers.
 */

import * as React from "react";
import { ImageIcon, UploadCloudIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { resolveMediaUrl } from "@/utils/media";

/** A single selected/uploaded image with enough metadata for archiving. */
export interface PropertyImage {
  /** Source URL — either a data URL (new upload) or a remote URL (existing). */
  url: string;
  /** Original file name (best-effort for remote URLs). */
  name: string;
  /** File size in bytes (0 for remote/unknown). */
  size: number;
  /** Short file-type token, e.g. "jpg", "png". */
  fileType: string;
  /** True when the image was added during the current editing session. */
  isNew?: boolean;
  /** Original File for API upload (only for newly picked images). */
  file?: File;
}

export interface PropertyImageUploadProps {
  /** Current image list (controlled). */
  images: PropertyImage[];
  /** Fired with the new full list whenever images are added or removed. */
  onChange: (images: PropertyImage[]) => void;
  /** Disable interaction while the parent is persisting. */
  disabled?: boolean;
  /** Soft cap on the number of images. */
  max?: number;
  className?: string;
}

/** Accept attribute for the hidden file input. */
const ACCEPT = "image/*";

/** Best-effort max file size (8 MB) — keeps data URLs manageable in mock mode. */
const MAX_FILE_BYTES = 8 * 1024 * 1024;

/** Longest edge (px) an uploaded image is downscaled to before storage. */
const MAX_DIMENSION = 1280;

/** JPEG quality used when re-encoding compressed uploads. */
const JPEG_QUALITY = 0.82;

/** Derive a short file-type token from a File or MIME string. */
function fileTypeFromMime(mime: string): string {
  const sub = mime.split("/")[1];
  if (!sub) return "img";
  return sub === "jpeg" ? "jpg" : sub;
}

/** Derive a friendly name from a URL when the real file name is unknown. */
function nameFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const last = u.pathname.split("/").filter(Boolean).pop();
    return last ? decodeURIComponent(last) : "image";
  } catch {
    return "image";
  }
}

/** Read a File into a data URL. */
function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Decode a (data or remote) URL into an HTMLImageElement. */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode image"));
    img.src = src;
  });
}

/**
 * Downscale + re-encode an image file into a compact data URL. This keeps the
 * stored payload small (important for the mock in-memory/localStorage layer)
 * while preserving a sensible display resolution.
 *
 * Falls back to the raw data URL when the canvas API is unavailable.
 */
async function processImageFile(file: File): Promise<{
  url: string;
  size: number;
  fileType: string;
}> {
  const raw = await readFileAsDataUrl(file);
  if (typeof document === "undefined") {
    return { url: raw, size: file.size, fileType: fileTypeFromMime(file.type) };
  }
  try {
    const img = await loadImage(raw);
    let { width, height } = img;
    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { url: raw, size: file.size, fileType: fileTypeFromMime(file.type) };
    }
    ctx.drawImage(img, 0, 0, width, height);
    const isPng = file.type === "image/png";
    const outType = isPng ? "image/png" : "image/jpeg";
    const url = canvas.toDataURL(outType, JPEG_QUALITY);
    const base64 = url.split(",")[1] ?? "";
    const size = Math.round((base64.length * 3) / 4);
    return { url, size, fileType: isPng ? "png" : "jpg" };
  } catch {
    return { url: raw, size: file.size, fileType: fileTypeFromMime(file.type) };
  }
}

export function PropertyImageUpload({
  images,
  onChange,
  disabled = false,
  max = 12,
  className,
}: PropertyImageUploadProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [reading, setReading] = React.useState(false);

  const remaining = Math.max(0, max - images.length);

  const ingest = React.useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
      if (files.length === 0) {
        toast.error("فقط فایل تصویری مجاز است.");
        return;
      }
      if (remaining <= 0) {
        toast.error(`حداکثر ${max} تصویر قابل افزودن است.`);
        return;
      }

      const slice = files.slice(0, remaining);
      const rejected: string[] = [];

      setReading(true);
      try {
        const next: PropertyImage[] = [];
        for (const file of slice) {
          if (file.size > MAX_FILE_BYTES) {
            rejected.push(file.name);
            continue;
          }
          const processed = await processImageFile(file);
          next.push({
            url: processed.url,
            name: file.name,
            size: processed.size,
            fileType: processed.fileType,
            isNew: true,
            file,
          });
        }
        if (next.length > 0) {
          onChange([...images, ...next]);
        }
        if (rejected.length > 0) {
          toast.error(
            `اندازه این فایل‌ها بیشتر از ۸ مگابایت است: ${rejected.join("، ")}`,
          );
        }
        if (next.length > 0 && files.length > slice.length) {
          toast.info(`تنها ${slice.length} تصویر اول اضافه شد (سقف ${max} تصویر).`);
        }
      } catch {
        toast.error("خواندن تصویر ناموفق بود. دوباره تلاش کنید.");
      } finally {
        setReading(false);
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
    // Reset so selecting the same file again still fires onChange.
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
    onChange(images.filter((_, i) => i !== index));
  };

  return (
    <div className={cn("space-y-3", className)}>
      {/* Dropzone */}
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
            {reading ? "در حال خواندن تصاویر…" : "تصاویر را اینجا رها کنید"}
          </p>
          <p className="text-xs text-muted-foreground">
            یا کلیک کنید تا انتخاب کنید — تا {max} تصویر (حداکثر ۸ مگابایت هر کدام)
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          className="hidden"
          onChange={handleInputChange}
          disabled={disabled || remaining <= 0}
        />
      </div>

      {/* Thumbnails */}
      {images.length > 0 ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {images.map((image, index) => (
            <div
              key={`${image.url}-${index}`}
              className="group relative aspect-square overflow-hidden rounded-lg border border-border/60 bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveMediaUrl(image.url) ?? image.url}
                alt={image.name}
                className="size-full object-cover"
                loading="lazy"
              />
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
              {image.isNew ? (
                <span className="absolute bottom-1 left-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                  جدید
                </span>
              ) : null}
            </div>
          ))}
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
 * Normalize an array of plain URL strings (e.g. from an existing property) into
 * the richer `PropertyImage` shape expected by the uploader. Non-new items are
 * flagged so the parent can skip re-archiving them on submit.
 */
export function urlsToPropertyImages(urls: string[]): PropertyImage[] {
  return urls.map((url) => {
    const ext = nameFromUrl(url).split(".").pop();
    return {
      url,
      name: nameFromUrl(url),
      size: 0,
      fileType: ext && /^[a-z0-9]{2,4}$/i.test(ext) ? ext : "jpg",
      isNew: false,
    };
  });
}
