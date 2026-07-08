"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitCompare, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    href: "/dashboard/playground",
    label: "Playground",
    icon: Sparkles,
  },
  {
    href: "/dashboard/playground/compare",
    label: "Compare models",
    icon: GitCompare,
  },
] as const;

function isNavItemActive(pathname: string, href: string) {
  if (href === "/dashboard/playground") {
    return pathname === href || pathname === `${href}/`;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PlaygroundNavLinks() {
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isNavItemActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium tracking-tight transition-all duration-150 focus-visible:border-input focus-visible:ring-0 focus-visible:outline-none",
              active
                ? "border-brand-border/60 bg-brand-subtle/45 text-foreground shadow-sm shadow-brand-glow/10"
                : "border-transparent bg-transparent text-muted-foreground hover:border-border/50 hover:bg-muted/40 hover:text-foreground",
            )}
            aria-current={active ? "page" : undefined}
          >
            <Icon
              className={cn(
                "size-3.5 shrink-0",
                active
                  ? "text-brand-strong dark:text-brand"
                  : "text-muted-foreground/80",
              )}
            />
            {label}
          </Link>
        );
      })}
    </div>
  );
}
