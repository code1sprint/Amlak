/**
 * AMLAK CRM — Agency Service (real API)
 * Public GET for brand surfaces; authenticated mutations for settings.
 */

import type { AgencyProfile, UpdateAgencyInput } from "@/types";
import { apiRequest, apiUpload } from "@/services/http-client";

/** Fetch agency brand profile (public — no auth required). */
export async function getAgency(): Promise<AgencyProfile> {
  return apiRequest<AgencyProfile>("/api/v1/agency", { auth: false });
}

/** Update agency brand profile (requires SETTINGS.UPDATE). */
export async function updateAgency(
  data: UpdateAgencyInput,
): Promise<AgencyProfile> {
  return apiRequest<AgencyProfile>("/api/v1/agency", {
    method: "PUT",
    body: data,
  });
}

/** Upload light or dark logo (multipart field: logo). */
export async function uploadAgencyLogo(
  file: Blob,
  variant: "light" | "dark",
  filename = "logo.webp",
): Promise<AgencyProfile> {
  const form = new FormData();
  form.append("logo", file, filename);
  form.append("variant", variant);
  return apiUpload<AgencyProfile>("/api/v1/agency/logo", form);
}

/** Upload favicon (SUPER_ADMIN only). Multipart field: favicon. */
export async function uploadAgencyFavicon(
  file: Blob,
  filename = "favicon.webp",
): Promise<AgencyProfile> {
  const form = new FormData();
  form.append("favicon", file, filename);
  return apiUpload<AgencyProfile>("/api/v1/agency/favicon", form);
}
