"use client";

/**
 * Landing CMS context — loads public site content with static fallback.
 */

import * as React from "react";

import type { LandingContent, UpdateLandingInput } from "@/types";
import { DEFAULT_LANDING } from "@/lib/default-landing";
import { resolveAgencyPlaceholders } from "@/lib/agency-placeholders";
import { useAgency } from "@/components/agency-provider";
import * as landingService from "@/services/landing-service";

type LandingContextValue = {
  content: LandingContent;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  update: (data: UpdateLandingInput) => Promise<LandingContent>;
  uploadMedia: (
    file: Blob,
    kind?: "hero" | "agent" | "blog" | "og" | "featured" | "general",
    filename?: string,
    mediaId?: string,
  ) => Promise<{ url: string }>;
};

const LandingContext = React.createContext<LandingContextValue | null>(null);

export function LandingContentProvider({
  children,
  initialContent,
}: {
  children: React.ReactNode;
  /** Optional SSR-seeded CMS payload (home page). */
  initialContent?: LandingContent | null;
}) {
  const [content, setContent] = React.useState<LandingContent>(() =>
    initialContent
      ? landingService.mergeLandingWithDefaults(initialContent)
      : DEFAULT_LANDING,
  );
  const [loading, setLoading] = React.useState(!initialContent);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await landingService.getLanding();
      setContent(landingService.mergeLandingWithDefaults(data));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "بارگذاری محتوای سایت ناموفق بود",
      );
      setContent(DEFAULT_LANDING);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refresh();
    const handleRefresh = () => {
      void refresh();
    };
    window.addEventListener("landing:refresh", handleRefresh);
    return () => {
      window.removeEventListener("landing:refresh", handleRefresh);
    };
  }, [refresh]);

  const update = React.useCallback(async (data: UpdateLandingInput) => {
    const next = await landingService.updateLanding(data);
    const merged = landingService.mergeLandingWithDefaults(next);
    setContent(merged);
    return merged;
  }, []);

  const uploadMedia = React.useCallback(
    async (
      file: Blob,
      kind:
        | "hero"
        | "agent"
        | "blog"
        | "og"
        | "featured"
        | "general" = "general",
      filename = "image.jpg",
      mediaId?: string,
    ) => landingService.uploadLandingMedia(file, kind, filename, mediaId),
    [],
  );

  const { agency } = useAgency();
  const resolvedContent = React.useMemo(
    () => resolveAgencyPlaceholders(content, agency),
    [content, agency],
  );

  const value = React.useMemo(
    () => ({
      content: resolvedContent,
      loading,
      error,
      refresh,
      update,
      uploadMedia,
    }),
    [resolvedContent, loading, error, refresh, update, uploadMedia],
  );

  return (
    <LandingContext.Provider value={value}>{children}</LandingContext.Provider>
  );
}

export function useLandingContent(): LandingContextValue {
  const ctx = React.useContext(LandingContext);
  if (!ctx) {
    return {
      content: DEFAULT_LANDING,
      loading: false,
      error: null,
      refresh: async () => undefined,
      update: async () => DEFAULT_LANDING,
      uploadMedia: async () => ({ url: "" }),
    };
  }
  return ctx;
}

/** Whether a CMS-managed section should render. */
export function useSectionVisible(
  key: keyof LandingContent["visibility"],
): boolean {
  const { content } = useLandingContent();
  return content.visibility?.[key] !== false;
}
