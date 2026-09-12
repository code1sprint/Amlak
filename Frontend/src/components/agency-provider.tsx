"use client";

/**
 * Agency brand context — loads public profile and applies primary color CSS var.
 */

import * as React from "react";

import type { AgencyProfile, UpdateAgencyInput } from "@/types";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import * as agencyService from "@/services/agency-service";

type AgencyContextValue = {
  agency: AgencyProfile;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  update: (data: UpdateAgencyInput) => Promise<AgencyProfile>;
  uploadLogo: (
    file: Blob,
    variant: "light" | "dark",
    filename?: string,
  ) => Promise<AgencyProfile>;
};

const AgencyContext = React.createContext<AgencyContextValue | null>(null);

function applyPrimaryColor(hex: string | undefined) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const color = (hex || DEFAULT_AGENCY.primaryColor).trim();
  if (!color) return;
  root.style.setProperty("--agency-primary", color);
  // Soft override of design-system brand primary (keeps dark-mode oklch when unset).
  root.style.setProperty("--brand-primary", color);
  root.style.setProperty("--primary", color);
}

export function AgencyProvider({ children }: { children: React.ReactNode }) {
  const [agency, setAgency] = React.useState<AgencyProfile>(DEFAULT_AGENCY);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await agencyService.getAgency();
      setAgency(data);
      applyPrimaryColor(data.primaryColor);
    } catch (err) {
      setError(err instanceof Error ? err.message : "بارگذاری هویت آژانس ناموفق بود");
      setAgency(DEFAULT_AGENCY);
      applyPrimaryColor(DEFAULT_AGENCY.primaryColor);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const update = React.useCallback(async (data: UpdateAgencyInput) => {
    const next = await agencyService.updateAgency(data);
    setAgency(next);
    applyPrimaryColor(next.primaryColor);
    return next;
  }, []);

  const uploadLogo = React.useCallback(
    async (file: Blob, variant: "light" | "dark", filename = "logo.jpg") => {
      const next = await agencyService.uploadAgencyLogo(file, variant, filename);
      setAgency(next);
      return next;
    },
    [],
  );

  const value = React.useMemo(
    () => ({ agency, loading, error, refresh, update, uploadLogo }),
    [agency, loading, error, refresh, update, uploadLogo],
  );

  return (
    <AgencyContext.Provider value={value}>{children}</AgencyContext.Provider>
  );
}

export function useAgency(): AgencyContextValue {
  const ctx = React.useContext(AgencyContext);
  if (!ctx) {
    return {
      agency: DEFAULT_AGENCY,
      loading: false,
      error: null,
      refresh: async () => undefined,
      update: async () => DEFAULT_AGENCY,
      uploadLogo: async () => DEFAULT_AGENCY,
    };
  }
  return ctx;
}
