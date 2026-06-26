import { SiteHeader } from "@/components/site-header";
import { LandingCta } from "@/components/landing/landing-cta";
import { LandingDashboardShowcase } from "@/components/landing/landing-dashboard-showcase";
import { LandingDeveloper } from "@/components/landing/landing-developer";
import { LandingFeaturesBento } from "@/components/landing/landing-features-bento";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingHowItWorks } from "@/components/landing/landing-how-it-works";
import { LandingPillars } from "@/components/landing/landing-pillars";
import { LandingPlatformVision } from "@/components/landing/landing-platform-vision";
import { LandingProblems } from "@/components/landing/landing-problems";
import { LandingProviders } from "@/components/landing/landing-providers";
import { LandingReliability } from "@/components/landing/landing-reliability";
import { LandingSecurity } from "@/components/landing/landing-security";
import { LandingShell } from "@/components/landing/landing-shell";
import { LandingSolution } from "@/components/landing/landing-solution";

export default function Home() {
  return (
    <LandingShell>
      <SiteHeader variant="marketing" />
      {/* Offset for fixed landing header */}
      <div className="h-(--site-header-height) shrink-0" aria-hidden />
      <main>
        <LandingHero />
        <LandingProviders />
        <LandingProblems />
        <LandingSolution />
        <LandingPlatformVision />
        <LandingHowItWorks />
        <LandingPillars />
        <LandingFeaturesBento />
        <LandingDeveloper />
        <LandingDashboardShowcase />
        <LandingReliability />
        <LandingSecurity />
        <LandingCta />
      </main>
      <LandingFooter />
    </LandingShell>
  );
}
