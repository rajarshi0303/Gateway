"use client";

import Image from "next/image";
import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  PROVIDER_LABELS,
  type ProviderName,
} from "@/lib/validations/provider-keys";

const PROVIDER_LOGOS: Record<ProviderName, string> = {
  openai: "/providers/OpenAI logo.jpg",
  anthropic: "/providers/Claude logo.webp",
};

function isKnownProvider(provider: string): provider is ProviderName {
  return provider in PROVIDER_LOGOS;
}

type ProviderLogoProps = {
  provider: string;
  size?: number;
  className?: string;
  containerClassName?: string;
};

export function ProviderLogo({
  provider,
  size = 28,
  className,
  containerClassName,
}: ProviderLogoProps) {
  const normalized = provider.toLowerCase();
  const src = isKnownProvider(normalized) ? PROVIDER_LOGOS[normalized] : null;
  const label = isKnownProvider(normalized)
    ? PROVIDER_LABELS[normalized]
    : provider;

  if (!src) {
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/30 text-muted-foreground",
          containerClassName,
        )}
        style={{ width: size, height: size }}
        title={label}
      >
        <Sparkles
          className="shrink-0"
          style={{ width: size * 0.45, height: size * 0.45 }}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-lg border border-border/60",
        containerClassName,
      )}
      style={{ width: size, height: size }}
      title={label}
    >
      <Image
        src={src}
        alt={label}
        fill
        sizes={`${size}px`}
        className={cn("object-cover", className)}
      />
    </div>
  );
}
