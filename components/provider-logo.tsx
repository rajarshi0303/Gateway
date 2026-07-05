"use client";

import Image from "next/image";
import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  PROVIDER_LABELS,
  type ProviderName,
} from "@/lib/validations/provider-keys";

const PROVIDER_LOGOS: Record<string, string> = {
  openai: "/providers/OpenAI logo.jpg",
  anthropic: "/providers/Claude logo.webp",
  gemini: "/providers/Gemini logo.jpg",
  mistral: "/providers/mistral logo.png",
  groq: "/providers/grok_logo.png",
  deepseek: "/providers/deep-seek-logo.png",
  perplexity: "/providers/Perplexity-logo.png",
  huggingface: "/providers/hugging-face-logo.png",
};

const PROVIDER_DISPLAY_LABELS: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  gemini: "Gemini",
  mistral: "Mistral",
  groq: "Groq",
  deepseek: "DeepSeek",
  perplexity: "Perplexity",
  huggingface: "Hugging Face",
};

function isKnownProvider(provider: string): provider is ProviderName {
  return provider in PROVIDER_LABELS;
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
  const src = PROVIDER_LOGOS[normalized] ?? null;
  const label = isKnownProvider(normalized)
    ? PROVIDER_LABELS[normalized]
    : (PROVIDER_DISPLAY_LABELS[normalized] ?? provider);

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
