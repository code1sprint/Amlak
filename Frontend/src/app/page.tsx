import type { Metadata } from "next";

import { SmoothScroll } from "@/components/landing/effects/smooth-scroll";
import { ScrollProgress } from "@/components/landing/effects/ambient";
import { SiteNav } from "@/components/landing/site-nav";
import { SiteFooter } from "@/components/landing/sections/footer";
import { HeroSection } from "@/components/landing/sections/hero";
import { TrustedBySection } from "@/components/landing/sections/trusted-by";
import { SmartSearchSection } from "@/components/landing/sections/smart-search";
import { FeaturedPropertiesSection } from "@/components/landing/sections/featured-properties";
import { MapSection } from "@/components/landing/sections/map";
import { CategoriesSection } from "@/components/landing/sections/categories";
import { WhySection } from "@/components/landing/sections/why";
import { WorkflowSection } from "@/components/landing/sections/workflow";
import { AnalyticsSection } from "@/components/landing/sections/analytics";
import { TestimonialsSection } from "@/components/landing/sections/testimonials";
import { AgentsSection } from "@/components/landing/sections/agents";
import { MobileSection } from "@/components/landing/sections/mobile";
import { BlogSection } from "@/components/landing/sections/blog";
import { FaqSection } from "@/components/landing/sections/faq";
import { CtaSection } from "@/components/landing/sections/cta";

export const metadata: Metadata = {
  title: "املک | پلتفرم هوشمند خرید، فروش و اجاره املاک",
  description:
    "جستجوی هوشمند املاک، نقشهٔ تعاملی، املاک تأییدشده و مشاوران حرفه‌ای. خرید، فروش و اجارهٔ خانه با اطمینان کامل در املک.",
  keywords: ["املاک", "خرید خانه", "اجاره آپارتمان", "ویلا", "مشاور املاک", "نقشه املاک"],
};

/**
 * AMLAK — public real-estate platform landing page.
 * Composes the sticky nav, all marketing sections and the footer inside a
 * Lenis-powered smooth-scroll context.
 */
export default function Home() {
  return (
    <SmoothScroll>
      <ScrollProgress />
      <SiteNav />
      <main className="relative">
        <HeroSection />
        <TrustedBySection />
        <SmartSearchSection />
        <FeaturedPropertiesSection />
        <MapSection />
        <CategoriesSection />
        <WhySection />
        <WorkflowSection />
        <AnalyticsSection />
        <TestimonialsSection />
        <AgentsSection />
        <MobileSection />
        <BlogSection />
        <FaqSection />
        <CtaSection />
      </main>
      <SiteFooter />
    </SmoothScroll>
  );
}
