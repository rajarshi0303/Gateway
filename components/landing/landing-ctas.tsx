"use client";

import Link from "next/link";
import { SignUpButton, Show } from "@clerk/nextjs";

import { cn } from "@/lib/utils";

const primaryClass =
  "inline-flex h-12 items-center justify-center rounded-full bg-linear-to-r from-brand to-primary px-7 text-sm font-medium text-primary-foreground shadow-lg shadow-brand-glow/35 transition-all hover:brightness-110 hover:shadow-brand-glow/50";

const secondaryClass =
  "inline-flex h-12 items-center justify-center rounded-full border border-brand-border/60 bg-card/60 px-7 text-sm font-medium text-foreground backdrop-blur-sm transition-all hover:border-brand-border hover:bg-brand-subtle/40";

export function LandingPrimaryCta({
  label = "Get early access",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <>
      <Show when="signed-out">
        <SignUpButton forceRedirectUrl="/dashboard">
          <button className={cn(primaryClass, className)}>{label}</button>
        </SignUpButton>
      </Show>
      <Show when="signed-in">
        <Link href="/dashboard" className={cn(primaryClass, className)}>
          Go to Dashboard
        </Link>
      </Show>
    </>
  );
}

export function LandingSecondaryCta({
  href = "/docs",
  label = "Read the docs",
  className,
}: {
  href?: string;
  label?: string;
  className?: string;
}) {
  return (
    <Link href={href} className={cn(secondaryClass, className)}>
      {label}
    </Link>
  );
}

export function LandingCtaGroup({
  className,
  primaryLabel,
}: {
  className?: string;
  primaryLabel?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 sm:flex-row sm:justify-center",
        className,
      )}
    >
      <LandingPrimaryCta label={primaryLabel} />
      <LandingSecondaryCta />
    </div>
  );
}
