"use client";

import * as React from "react";

import { AppErrorPage } from "@/components/error";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
};

/** Print-route errors — full dedicated canvas (no app chrome). */
export default function PrintError({ error, reset, unstable_retry }: ErrorPageProps) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <AppErrorPage
      kind="error"
      digest={error.digest}
      onRetry={unstable_retry ?? reset}
    />
  );
}
