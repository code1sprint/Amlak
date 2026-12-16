import { apiRequest } from "@/services/http-client";
import type { LicenseStatusSnapshot } from "@/types/license";

export async function getLicenseStatus(): Promise<LicenseStatusSnapshot> {
  return apiRequest<LicenseStatusSnapshot>("/api/v1/license/status");
}

export async function refreshLicenseStatus(): Promise<LicenseStatusSnapshot> {
  return apiRequest<LicenseStatusSnapshot>("/api/v1/license/refresh", {
    method: "POST",
  });
}
