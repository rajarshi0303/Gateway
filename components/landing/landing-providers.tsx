import Image from "next/image";

import { LandingReveal } from "@/components/landing/landing-reveal";

export function LandingProviders() {
  return (
    <section className="border-y border-border/50 bg-card/20 py-10 backdrop-blur-sm">
      <LandingReveal>
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-6 sm:px-10">
          <p className="text-center text-sm font-medium text-muted-foreground">
            One integration. Every provider your team already uses.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-10 sm:gap-14">
            <Image
              src="/providers/OpenAI logo.jpg"
              alt="OpenAI"
              width={120}
              height={32}
              className="h-8 w-auto object-contain opacity-80 grayscale transition-all hover:opacity-100 hover:grayscale-0 dark:brightness-110"
            />
            <Image
              src="/providers/Claude logo.webp"
              alt="Anthropic"
              width={120}
              height={32}
              className="h-8 w-auto object-contain opacity-80 grayscale transition-all hover:opacity-100 hover:grayscale-0 dark:brightness-110"
            />
          </div>
        </div>
      </LandingReveal>
    </section>
  );
}
