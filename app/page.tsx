import { SiteHeader } from "@/components/site-header";
import { LandingAnalyticsShowcase } from "@/components/landing/landing-analytics-showcase";
import { LandingCta } from "@/components/landing/landing-cta";
import { LandingFeaturesBento } from "@/components/landing/landing-features-bento";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingGovernanceSafety } from "@/components/landing/landing-governance-safety";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingMcpHub } from "@/components/landing/landing-mcp-hub";
import { LandingPlatformVision } from "@/components/landing/landing-platform-vision";
import { LandingPromptLab } from "@/components/landing/landing-prompt-lab";
import { LandingProviders } from "@/components/landing/landing-providers";
import { LandingShell } from "@/components/landing/landing-shell";
import { LandingSmartMemory } from "@/components/landing/landing-smart-memory";

export default function Home() {
  return (
    <LandingShell>
      <SiteHeader variant="marketing" />
      {/* Offset for fixed landing header */}
      <div className="h-(--site-header-height) shrink-0" aria-hidden />
      <main>
        <LandingHero />
        <LandingPlatformVision />
        <LandingSmartMemory />
        <LandingMcpHub />
        <LandingProviders />
        <LandingAnalyticsShowcase />
        <LandingGovernanceSafety />
        <LandingPromptLab />
        <LandingFeaturesBento />
        <LandingCta />
      </main>
      <LandingFooter />
    </LandingShell>
  );
}
