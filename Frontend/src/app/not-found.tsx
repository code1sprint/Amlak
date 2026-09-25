import type { Metadata } from "next";

import { AppErrorPage } from "@/components/error";

export const metadata: Metadata = {
  title: "صفحه پیدا نشد",
  description: "آدرسی که دنبال آن هستید در املاک پالیز وجود ندارد.",
  robots: { index: false, follow: false },
};

/** Unmatched URLs and `notFound()` — dedicated 404 canvas. */
export default function NotFound() {
  return <AppErrorPage kind="not-found" />;
}
