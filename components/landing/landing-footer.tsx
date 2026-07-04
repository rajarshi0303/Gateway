import Link from "next/link";

import { AxionFooterBrand } from "@/components/axion-logo";
import { LANDING_ANCHORS } from "@/components/landing/landing-data";

const FOOTER_LINKS = [
  { label: "Platform", href: `#${LANDING_ANCHORS.platform}` },
  { label: "Features", href: `#${LANDING_ANCHORS.features}` },
  { label: "How it works", href: `#${LANDING_ANCHORS.howItWorks}` },
  { label: "Developers", href: `#${LANDING_ANCHORS.developers}` },
  { label: "Security", href: `#${LANDING_ANCHORS.security}` },
  { label: "Docs", href: "/docs" },
  { label: "Analytics", href: "/dashboard" },
] as const;

export function LandingFooter() {
  return (
    <footer className="relative border-t border-border/60 bg-card/30 px-6 py-12 backdrop-blur-sm sm:px-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-3">
          <AxionFooterBrand className="text-sm font-medium" />
          <p className="max-w-xs text-sm text-muted-foreground">
            AI infrastructure for teams who route, govern, and observe production
            AI — from gateway to memory and tooling.
          </p>
        </div>
        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-3"
        >
          {FOOTER_LINKS.map((link) =>
            link.href.startsWith("#") ? (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ),
          )}
        </nav>
      </div>
      <div className="mx-auto mt-10 max-w-7xl border-t border-border/50 pt-6 text-center text-xs text-muted-foreground sm:text-left">
        &copy; {new Date().getFullYear()}{" "}
        <AxionFooterBrand className="font-medium" />. All rights reserved.
      </div>
    </footer>
  );
}
