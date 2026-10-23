"use client";

import * as React from "react";
import {
  CHANGELOG_RELEASES,
  CHANGELOG_STORAGE_KEY,
  getLatestRelease,
} from "@/constants/changelog";
import { useMounted } from "@/hooks/use-mounted";

const SESSION_PROMPT_KEY = "amlak_crm_changelog_prompted_session";

export function useChangelog() {
  const mounted = useMounted();
  const [isOpen, setIsOpen] = React.useState(false);
  const [hasUnread, setHasUnread] = React.useState(false);

  const latestRelease = React.useMemo(() => getLatestRelease(), []);

  React.useEffect(() => {
    if (!latestRelease) return;

    try {
      const lastSeen = window.localStorage.getItem(CHANGELOG_STORAGE_KEY);
      const isNewVersion = lastSeen !== latestRelease.version;

      const timer = window.setTimeout(() => {
        setHasUnread(isNewVersion);

        // Auto popup once per session if a new update is released
        const alreadyPrompted =
          window.sessionStorage.getItem(SESSION_PROMPT_KEY) === latestRelease.version;

        if (isNewVersion && !alreadyPrompted) {
          window.sessionStorage.setItem(SESSION_PROMPT_KEY, latestRelease.version);
          setIsOpen(true);
        }
      }, 800);

      return () => window.clearTimeout(timer);
    } catch {
      // localStorage may fail in private browsing
    }
  }, [latestRelease]);

  const markAsRead = React.useCallback(() => {
    if (!latestRelease) return;
    try {
      window.localStorage.setItem(CHANGELOG_STORAGE_KEY, latestRelease.version);
      setHasUnread(false);
    } catch {
      // ignore
    }
  }, [latestRelease]);

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (!open && hasUnread) {
        // When user closes the modal, consider the latest version viewed
        markAsRead();
      }
    },
    [hasUnread, markAsRead]
  );

  return {
    mounted,
    isOpen,
    setIsOpen: handleOpenChange,
    hasUnread,
    markAsRead,
    latestRelease,
    releases: CHANGELOG_RELEASES,
  };
}
