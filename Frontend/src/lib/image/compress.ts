import imageCompression from "browser-image-compression";

import {
  IMAGE_MAX_DIMENSION,
  IMAGE_MAX_INPUT_BYTES,
  IMAGE_MAX_INPUT_MB,
  IMAGE_OUTPUT_EXT,
  IMAGE_OUTPUT_MIME,
  IMAGE_QUALITY,
} from "./constants";
import {
  ImageValidationError,
  isAllowedImageMime,
  persianErrorMessage,
  validateImageFile,
} from "./validate";

export interface CompressImageOptions {
  maxDimension?: number;
  quality?: number;
  /** Optional progress 0..1 */
  onProgress?: (progress: number) => void;
}

export interface CompressedImage {
  file: File;
  previewUrl: string;
  width?: number;
  height?: number;
}

function safeWebpName(originalName: string): string {
  const base = originalName.replace(/\.[^.]+$/, "").trim() || "image";
  const sanitized = base.replace(/[^\w\u0600-\u06FF-]+/g, "_").slice(0, 80);
  return `${sanitized || "image"}${IMAGE_OUTPUT_EXT}`;
}

function assertProcessableImage(file: File) {
  if (!file.type.startsWith("image/")) {
    throw new ImageValidationError(
      "UNSUPPORTED_IMAGE_TYPE",
      "فقط فایل تصویری مجاز است.",
      file.name,
    );
  }
  // Strict check for user-picked files; canvas intermediates still must be jpeg/png/webp.
  if (!isAllowedImageMime(file.type)) {
    throw new ImageValidationError(
      "UNSUPPORTED_IMAGE_TYPE",
      `فرمت «${file.name}» پشتیبانی نمی‌شود. فقط JPEG، PNG و WebP مجاز است.`,
      file.name,
    );
  }
  if (file.size > IMAGE_MAX_INPUT_BYTES) {
    throw new ImageValidationError(
      "IMAGE_TOO_LARGE",
      `حجم «${file.name}» بیشتر از ${IMAGE_MAX_INPUT_MB} مگابایت است.`,
      file.name,
    );
  }
  if (file.size <= 0) {
    throw new ImageValidationError(
      "INVALID_IMAGE",
      `فایل «${file.name}» خالی است.`,
      file.name,
    );
  }
}

/**
 * Validate + resize + compress + convert to WebP in the browser.
 * Output is always image/webp with a .webp filename.
 */
export async function compressImageToWebP(
  input: File | Blob,
  options: CompressImageOptions = {},
): Promise<CompressedImage> {
  const file =
    input instanceof File
      ? input
      : new File([input], `image${IMAGE_OUTPUT_EXT}`, {
          type:
            input.type && input.type.startsWith("image/")
              ? input.type
              : "image/jpeg",
        });

  if (input instanceof File) {
    validateImageFile(file);
  } else {
    assertProcessableImage(file);
  }

  try {
    const compressed = await imageCompression(file, {
      maxSizeMB: IMAGE_MAX_INPUT_BYTES / (1024 * 1024),
      maxWidthOrHeight: options.maxDimension ?? IMAGE_MAX_DIMENSION,
      useWebWorker: true,
      fileType: IMAGE_OUTPUT_MIME,
      initialQuality: options.quality ?? IMAGE_QUALITY,
      alwaysKeepResolution: false,
      onProgress: options.onProgress,
    });

    const outBlob =
      compressed instanceof Blob ? compressed : new Blob([compressed]);

    if (outBlob.type && !outBlob.type.startsWith("image/")) {
      throw new ImageValidationError(
        "INVALID_IMAGE",
        "خروجی تصویر معتبر نیست.",
        file.name,
      );
    }

    const outFile = new File([outBlob], safeWebpName(file.name), {
      type: IMAGE_OUTPUT_MIME,
      lastModified: Date.now(),
    });

    return {
      file: outFile,
      previewUrl: URL.createObjectURL(outFile),
    };
  } catch (err) {
    if (err instanceof ImageValidationError) throw err;
    throw new ImageValidationError(
      "INVALID_IMAGE",
      persianErrorMessage(err) || `تصویر «${file.name}» قابل پردازش نیست.`,
      file.name,
    );
  }
}

/** Compress many images; failures are collected per-file without aborting the rest. */
export async function compressImagesToWebP(
  files: File[],
  options: CompressImageOptions & {
    onFileProgress?: (index: number, total: number, name: string) => void;
  } = {},
): Promise<{
  ok: CompressedImage[];
  failed: { name: string; message: string }[];
}> {
  const ok: CompressedImage[] = [];
  const failed: { name: string; message: string }[] = [];
  const total = files.length;

  for (let i = 0; i < files.length; i++) {
    const file = files[i]!;
    options.onFileProgress?.(i + 1, total, file.name);
    try {
      const result = await compressImageToWebP(file, options);
      ok.push(result);
    } catch (err) {
      failed.push({
        name: file.name,
        message: persianErrorMessage(err),
      });
    }
  }

  return { ok, failed };
}

export function revokePreviewUrl(url: string | undefined | null) {
  if (url && url.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}
