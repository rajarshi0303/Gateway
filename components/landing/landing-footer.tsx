import Link from "next/link";

import { AxionFooterBrand } from "@/components/axion-logo";
import { LANDING_ANCHORS } from "@/components/landing/landing-data";

const FOOTER_LINKS = [
  { label: "Platform", href: `#${LANDING_ANCHORS.platform}` },
  { label: "Routing", href: `#${LANDING_ANCHORS.routing}` },
  { label: "Analytics", href: `#${LANDING_ANCHORS.analytics}` },
  { label: "Smart Memory", href: `#${LANDING_ANCHORS.smartMemory}` },
  { label: "MCP Hub", href: `#${LANDING_ANCHORS.mcpHub}` },
  { label: "Docs", href: "/docs" },
] as const;

export function LandingFooter() {
  return (
    <footer className="landing-footer relative border-t border-border/40 py-10 sm:py-12">
      <div className="landing-container flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-3">
          <AxionFooterBrand className="text-sm font-medium" />
          <p className="max-w-xs text-sm text-muted-foreground">
            The AI control plane for production applications. Connect AI
            providers, memory, and MCP tools through a single API.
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
      <div className="landing-container mt-8 border-t border-border/50 pt-6 text-center text-xs text-muted-foreground sm:text-left">
        &copy; {new Date().getFullYear()}{" "}
        <AxionFooterBrand className="font-medium" />. All rights reserved.
      </div>
    </footer>
  );
}
