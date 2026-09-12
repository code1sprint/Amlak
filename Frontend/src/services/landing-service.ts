/**
 * AMLAK CRM — Landing CMS Service (real API)
 * Public GET for landing page; authenticated mutations for settings.
 */

import type { LandingContent, UpdateLandingInput } from "@/types";
import { apiRequest, apiUpload } from "@/services/http-client";

/** Fetch landing CMS payload (public — no auth required). */
export async function getLanding(): Promise<LandingContent> {
  return apiRequest<LandingContent>("/api/v1/landing", { auth: false });
}

/** Update landing CMS (requires SETTINGS.UPDATE). */
export async function updateLanding(
  data: UpdateLandingInput,
): Promise<LandingContent> {
  return apiRequest<LandingContent>("/api/v1/landing", {
    method: "PUT",
    body: data,
  });
}

/** Upload landing media (multipart field: file). Returns public URL. */
export async function uploadLandingMedia(
  file: Blob,
  kind: "hero" | "agent" | "blog" | "og" | "general" = "general",
  filename = "image.jpg",
): Promise<{ url: string }> {
  const form = new FormData();
  form.append("file", file, filename);
  form.append("kind", kind);
  return apiUpload<{ url: string }>("/api/v1/landing/media", form);
}
