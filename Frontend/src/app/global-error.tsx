"use client";

import * as React from "react";
import localFont from "next/font/local";

import { ThemeProvider } from "@/components/theme-provider";
import { AppErrorPage } from "@/components/error";
import "./globals.css";

/** Dana Pro Variable (~71KB) — single file covering weights 100–900. */
const dana = localFont({
  src: "../../public/Fonts/DanaVF.woff2",
  variable: "--font-dana",
  weight: "100 900",
  style: "normal",
  display: "swap",
  preload: true,
});

/** Doran — display typeface for headings on error views. */
const doran = localFont({
  src: [
    { path: "../../public/Fonts/Doran-Bold.woff2", weight: "700", style: "normal" },
    { path: "../../public/Fonts/Doran-ExtraBold.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-doran",
  display: "swap",
  preload: true,
});

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
};

/**
 * Last-resort fallback when the root layout itself crashes.
 * Replaces `<html>` / `<body>` and must stay independent of failed providers.
 */
export default function GlobalError({ error, reset, unstable_retry }: ErrorPageProps) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${dana.variable} ${doran.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AppErrorPage
            kind="error"
            digest={error.digest}
            onRetry={unstable_retry ?? reset}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
