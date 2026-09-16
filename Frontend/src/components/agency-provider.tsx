"use client";

/**
 * Agency brand context — loads public profile and applies primary color CSS var.
 * Also syncs browser favicon link tags when the agency favicon changes.
 */

import * as React from "react";

import type { AgencyProfile, UpdateAgencyInput } from "@/types";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import {
  MEDIA_DARK,
  MEDIA_LIGHT,
  resolveThemeFavicons,
} from "@/lib/agency-icons";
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
  uploadFavicon: (file: Blob, filename?: string) => Promise<AgencyProfile>;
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

function upsertLink(
  rel: string,
  attrs: { href: string; sizes?: string; type?: string; media?: string },
) {
  const parts = [`link[rel="${rel}"]`];
  if (attrs.media) parts.push(`[media="${attrs.media}"]`);
  else parts.push(":not([media])");
  if (attrs.sizes) parts.push(`[sizes="${attrs.sizes}"]`);
  else parts.push(":not([sizes])");
  const selector = parts.join("");
  let link = document.head.querySelector<HTMLLinkElement>(selector);
  if (!link) {
    link = document.createElement("link");
    link.rel = rel;
    document.head.appendChild(link);
  }
  link.href = attrs.href;
  if (attrs.sizes) link.sizes = attrs.sizes;
  else link.removeAttribute("sizes");
  if (attrs.type) link.type = attrs.type;
  else link.removeAttribute("type");
  if (attrs.media) link.media = attrs.media;
  else link.removeAttribute("media");
}

/** Drop legacy icon links without a media query so they cannot override theme icons. */
function removeUnthemedIconLinks() {
  document.head
    .querySelectorAll<HTMLLinkElement>('link[rel="icon"]:not([media])')
    .forEach((el) => el.remove());
}

function applyFaviconLinks(agency: AgencyProfile) {
  if (typeof document === "undefined") return;
  const { forDarkChrome, forLightChrome, apple } = resolveThemeFavicons(agency);

  removeUnthemedIconLinks();

  // Light chrome → dark mark; dark chrome → light mark
  upsertLink("icon", {
    href: forLightChrome.icon16,
    sizes: "16x16",
    type: forLightChrome.type,
    media: MEDIA_LIGHT,
  });
  upsertLink("icon", {
    href: forLightChrome.icon32,
    sizes: "32x32",
    type: forLightChrome.type,
    media: MEDIA_LIGHT,
  });
  upsertLink("icon", {
    href: forDarkChrome.icon16,
    sizes: "16x16",
    type: forDarkChrome.type,
    media: MEDIA_DARK,
  });
  upsertLink("icon", {
    href: forDarkChrome.icon32,
    sizes: "32x32",
    type: forDarkChrome.type,
    media: MEDIA_DARK,
  });
  upsertLink("apple-touch-icon", {
    href: apple.href,
    sizes: "180x180",
    type: apple.type,
  });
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
      applyFaviconLinks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "بارگذاری هویت آژانس ناموفق بود");
      setAgency(DEFAULT_AGENCY);
      applyPrimaryColor(DEFAULT_AGENCY.primaryColor);
      applyFaviconLinks(DEFAULT_AGENCY);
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
    applyFaviconLinks(next);
    return next;
  }, []);

  const uploadLogo = React.useCallback(
    async (file: Blob, variant: "light" | "dark", filename = "logo.jpg") => {
      const next = await agencyService.uploadAgencyLogo(file, variant, filename);
      setAgency(next);
      applyFaviconLinks(next);
      return next;
    },
    [],
  );

  const uploadFavicon = React.useCallback(
    async (file: Blob, filename = "favicon.webp") => {
      const next = await agencyService.uploadAgencyFavicon(file, filename);
      setAgency(next);
      applyFaviconLinks(next);
      return next;
    },
    [],
  );

  const value = React.useMemo(
    () => ({
      agency,
      loading,
      error,
      refresh,
      update,
      uploadLogo,
      uploadFavicon,
    }),
    [agency, loading, error, refresh, update, uploadLogo, uploadFavicon],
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
      uploadFavicon: async () => DEFAULT_AGENCY,
    };
  }
  return ctx;
}
