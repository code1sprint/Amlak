/** Shared image upload limits — keep in sync with Backend pkg/imageproc. */

export const IMAGE_MAX_INPUT_MB = 20;
export const IMAGE_MAX_INPUT_BYTES = IMAGE_MAX_INPUT_MB * 1024 * 1024;
export const IMAGE_MAX_DIMENSION = 1920;
export const IMAGE_QUALITY = 0.8;
export const IMAGE_MAX_COUNT = 20;
export const IMAGE_OUTPUT_MIME = "image/webp" as const;
export const IMAGE_OUTPUT_EXT = ".webp";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const IMAGE_ACCEPT_ATTR = "image/jpeg,image/jpg,image/png,image/webp";
