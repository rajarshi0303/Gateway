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

export function PlaygroundNavToolbar() {
  const pathname = usePathname();

  return (
    <div className="relative z-30 shrink-0 border-b border-border/50 bg-background px-3 py-2.5 sm:px-4">
      <div className="flex flex-wrap items-center gap-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isNavItemActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:border-input focus-visible:ring-0 focus-visible:outline-none",
                active
                  ? "border-brand-border/70 bg-brand-subtle/40 text-foreground"
                  : "border-border/60 bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground",
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="size-3.5 shrink-0" />
              {label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
