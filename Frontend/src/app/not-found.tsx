import type { Metadata } from "next";

import { AppErrorPage } from "@/components/error";

import { fetchAgencyForMetadata } from "@/lib/agency-icons";
import { DEFAULT_AGENCY } from "@/lib/default-agency";

export async function generateMetadata(): Promise<Metadata> {
  const agency = await fetchAgencyForMetadata();
  const name = agency.name || DEFAULT_AGENCY.name;
  return {
    title: "صفحه پیدا نشد",
    description: `آدرسی که دنبال آن هستید در ${name} وجود ندارد.`,
    robots: { index: false, follow: false },
  };
}

/** Unmatched URLs and `notFound()` — dedicated 404 canvas. */
export default function NotFound() {
  return <AppErrorPage kind="not-found" />;
}
