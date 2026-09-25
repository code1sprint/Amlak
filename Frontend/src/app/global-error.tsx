"use client";

import * as React from "react";
import localFont from "next/font/local";

import { ThemeProvider } from "@/components/theme-provider";
import { AppErrorPage } from "@/components/error";
import "./globals.css";

const vazirmatn = localFont({
  src: [
    { path: "../../public/Fonts/Vazirmatn-Thin.ttf", weight: "100", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-ExtraLight.ttf", weight: "200", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-Light.ttf", weight: "300", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-Medium.ttf", weight: "500", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-Bold.ttf", weight: "700", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-ExtraBold.ttf", weight: "800", style: "normal" },
    { path: "../../public/Fonts/Vazirmatn-Black.ttf", weight: "900", style: "normal" },
  ],
  variable: "--font-vazirmatn",
  display: "swap",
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
      className={`${vazirmatn.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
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
