"use client";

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
import { useSectionVisible } from "@/components/landing-content-provider";

/**
 * Public landing composition with CMS section visibility.
 * Featured + map stay always-on (not CMS-managed content).
 */
export function LandingPageView() {
  const showHero = useSectionVisible("hero");
  const showTrusted = useSectionVisible("trustedBy");
  const showSearch = useSectionVisible("smartSearch");
  const showCategories = useSectionVisible("categories");
  const showWhy = useSectionVisible("why");
  const showWorkflow = useSectionVisible("workflow");
  const showAnalytics = useSectionVisible("analytics");
  const showTestimonials = useSectionVisible("testimonials");
  const showAgents = useSectionVisible("agents");
  const showMobile = useSectionVisible("mobile");
  const showBlog = useSectionVisible("blog");
  const showFaq = useSectionVisible("faq");
  const showCta = useSectionVisible("cta");

  return (
    <SmoothScroll>
      <ScrollProgress />
      <SiteNav />
      <main className="relative">
        {showHero ? <HeroSection /> : null}
        {showTrusted ? <TrustedBySection /> : null}
        {showSearch ? <SmartSearchSection /> : null}
        <FeaturedPropertiesSection />
        <MapSection />
        {showCategories ? <CategoriesSection /> : null}
        {showWhy ? <WhySection /> : null}
        {showWorkflow ? <WorkflowSection /> : null}
        {showAnalytics ? <AnalyticsSection /> : null}
        {showTestimonials ? <TestimonialsSection /> : null}
        {showAgents ? <AgentsSection /> : null}
        {showMobile ? <MobileSection /> : null}
        {showBlog ? <BlogSection /> : null}
        {showFaq ? <FaqSection /> : null}
        {showCta ? <CtaSection /> : null}
      </main>
      <SiteFooter />
    </SmoothScroll>
  );
}
