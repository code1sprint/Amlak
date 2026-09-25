"use client";

import * as React from "react";

import { AppErrorPage } from "@/components/error";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
};

/** CRM segment errors — same canvas, fitted inside the app shell. */
export default function DashboardError({
  error,
  reset,
  unstable_retry,
}: ErrorPageProps) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <AppErrorPage
      kind="error"
      layout="inset"
      digest={error.digest}
      onRetry={unstable_retry ?? reset}
    />
  );
}
