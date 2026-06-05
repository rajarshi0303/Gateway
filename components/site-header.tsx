"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignInButton, SignUpButton, SignOutButton, Show } from "@clerk/nextjs";

import { cn } from "@/lib/utils";

function navLink(active: boolean) {
  return cn(
    "text-sm font-medium transition-colors",
    active
      ? "text-black dark:text-zinc-50"
      : "text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50",
  );
}

// Shared top navigation for the public surfaces (landing + docs). The links and
// auth buttons live here so the two never drift apart; `variant` only changes
// the outer bar styling — transparent and floating over the marketing hero, or
// a sticky bordered bar for docs.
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
          ? "sticky top-0 border-b border-border bg-background/80 px-6 py-3 backdrop-blur sm:px-10"
          : "relative px-8 py-6 sm:px-16",
      )}
    >
      <div className="flex items-center gap-6">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50"
        >
          AI Gateway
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
            <button className="text-sm font-medium text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50">
              Sign in
            </button>
          </SignInButton>
          <SignUpButton forceRedirectUrl="/dashboard">
            <button className="rounded-full bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200">
              Sign up
            </button>
          </SignUpButton>
        </Show>
        <Show when="signed-in">
          <SignOutButton redirectUrl="/">
            <button className="text-sm font-medium text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50">
              Logout
            </button>
          </SignOutButton>
        </Show>
      </div>
    </header>
  );
}
