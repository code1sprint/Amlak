import type { Metadata } from "next";

import { AboutPageView } from "@/components/landing/about-page-view";
import { DEFAULT_AGENCY } from "@/lib/default-agency";

export const metadata: Metadata = {
  title: `درباره ما | ${DEFAULT_AGENCY.name}`,
  description:
    DEFAULT_AGENCY.tagline ||
    "درباره ماموریت، ارزش‌ها و تیم مشاوران املاک پالیز",
};

/**
 * Public About Us page — brand story, values, team, and contact.
 */
export default function AboutPage() {
  return <AboutPageView />;
}
