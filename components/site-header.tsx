"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignInButton, SignUpButton, SignOutButton, Show } from "@clerk/nextjs";

import { cn } from "@/lib/utils";

function navLink(active: boolean) {
  return cn(
    "text-sm font-medium transition-colors",
    active
      ? "text-brand-strong dark:text-brand"
      : "text-muted-foreground hover:text-brand-strong dark:hover:text-brand",
  );
}

// Shared top navigation for public surfaces (landing + docs).
export function SiteHeader({
  variant = "marketing",
}: {
  variant?: "marketing" | "app";
}) {
  const pathname = usePathname();
  const isApp = variant === "app";

  return (
    <header
      className={cn(
        "z-30 flex items-center justify-between",
        isApp
          ? "axion-shimmer-top sticky top-0 border-b border-border/60 bg-background/85 px-6 py-3 backdrop-blur-xl sm:px-10"
          : "relative px-8 py-6 sm:px-16",
      )}
    >
      <div className="flex items-center gap-6">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-foreground"
        >
          Ax<span className="text-brand-strong">ion</span>
        </Link>
        <nav className="flex items-center gap-4">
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

      <div className="flex items-center gap-4">
        <Show when="signed-out">
          <SignInButton forceRedirectUrl="/dashboard">
            <button className="text-sm font-medium text-muted-foreground transition-colors hover:text-brand-strong dark:hover:text-brand">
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
