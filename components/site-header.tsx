"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignInButton, SignUpButton, SignOutButton, Show } from "@clerk/nextjs";

import { AxionLogoLink } from "@/components/axion-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

function navLink(active: boolean) {
  return cn(
    "text-sm font-medium transition-colors",
    active
      ? "text-brand-strong dark:text-brand"
      : "text-muted-foreground hover:text-brand-strong dark:hover:text-brand",
  );
}

export function SiteHeader({
  variant = "marketing",
}: {
  variant?: "marketing" | "app";
}) {
  const pathname = usePathname();
  const isApp = variant === "app";
  const isLanding = pathname === "/";

  return (
    <header
      className={cn(
        "flex items-center justify-between",
        isLanding
          ? "fixed inset-x-0 top-0 z-50 h-(--site-header-height) border-b border-border/50 bg-background/72 px-6 shadow-[0_1px_0_oklch(1_0_0/40%)] backdrop-blur-2xl backdrop-saturate-150 sm:px-10 dark:bg-background/65 dark:shadow-[0_1px_0_oklch(0.58_0.045_258/12%)]"
          : isApp
            ? "sticky top-0 z-50 h-(--site-header-height) border-b border-border/60 bg-background/85 px-6 backdrop-blur-xl sm:px-10"
            : "relative z-30 px-8 py-6 sm:px-16",
      )}
    >
      <div className="flex min-w-0 items-center gap-4 sm:gap-6">
        <AxionLogoLink href="/" size="md" brandImage />
        <nav className="hidden items-center gap-4 md:flex">
          <Show when="signed-in">
            <Link
              href="/dashboard"
              className={navLink(pathname === "/dashboard")}
            >
              Dashboard
            </Link>
          </Show>
          <Link href="/docs" className={navLink(pathname.startsWith("/docs"))}>
            Docs
          </Link>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <Show when="signed-out">
          <SignInButton forceRedirectUrl="/dashboard">
            <button className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-brand-strong sm:inline dark:hover:text-brand">
              Sign in
            </button>
          </SignInButton>
          <SignUpButton forceRedirectUrl="/dashboard">
            <button className="rounded-full bg-linear-to-r from-brand to-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-md shadow-brand-glow/35 transition-all hover:brightness-110">
              Sign up
            </button>
          </SignUpButton>
        </Show>
        <Show when="signed-in">
          <SignOutButton redirectUrl="/">
            <button className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              Logout
            </button>
          </SignOutButton>
        </Show>
      </div>
    </header>
  );
}
