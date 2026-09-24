import {
  ALLOWED_IMAGE_MIME_TYPES,
  IMAGE_MAX_COUNT,
  IMAGE_MAX_INPUT_BYTES,
  IMAGE_MAX_INPUT_MB,
  type AllowedImageMimeType,
} from "./constants";

export type ImageValidationCode =
  | "UNSUPPORTED_IMAGE_TYPE"
  | "IMAGE_TOO_LARGE"
  | "INVALID_IMAGE"
  | "TOO_MANY_IMAGES";

export class ImageValidationError extends Error {
  readonly code: ImageValidationCode;
  readonly fileName?: string;

  constructor(code: ImageValidationCode, message: string, fileName?: string) {
    super(message);
    this.name = "ImageValidationError";
    this.code = code;
    this.fileName = fileName;
  }
}

function normalizeMime(mime: string): string {
  return mime.trim().toLowerCase();
}

export function isAllowedImageMime(mime: string): mime is AllowedImageMimeType {
  const m = normalizeMime(mime);
  return (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(m);
}

/** Validate a single image file before processing. Does not decode pixels. */
export function validateImageFile(file: File): void {
  if (!file || !(file instanceof File)) {
    throw new ImageValidationError("INVALID_IMAGE", "فایل تصویر نامعتبر است.");
  }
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

/** Ensure a batch does not exceed the max image count for one operation. */
export function validateImageCount(
  existingCount: number,
  incomingCount: number,
  max = IMAGE_MAX_COUNT,
): void {
  if (existingCount + incomingCount > max) {
    throw new ImageValidationError(
      "TOO_MANY_IMAGES",
      `حداکثر ${max} تصویر در هر عملیات مجاز است.`,
    );
  }
}

export function persianErrorMessage(err: unknown): string {
  if (err instanceof ImageValidationError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return "پردازش تصویر ناموفق بود.";
}
