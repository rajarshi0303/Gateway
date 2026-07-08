"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  DollarSign,
  Gauge,
  LayoutGrid,
  MessageSquareText,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { DashboardFilterToolbarShell } from "./dashboard-filter-toolbar-shell";

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Request Analytics",
    icon: Activity,
    exact: true,
  },
  {
    href: "/dashboard/cost",
    label: "Cost Analytics",
    icon: DollarSign,
  },
  {
    href: "/dashboard/prompt-analytics",
    label: "Prompt Analytics",
    icon: MessageSquareText,
  },
  {
    href: "/dashboard/quality",
    label: "AI Quality Score",
    icon: Gauge,
    adminOnly: true,
  },
] as const;

function isNavItemActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href || pathname === `${href}/`;
  return pathname === href || pathname.startsWith(`${href}/`);
}

type AnalyticsNavToolbarProps = {
  showQualityLink?: boolean;
};

export function AnalyticsNavToolbar({
  showQualityLink = false,
}: AnalyticsNavToolbarProps) {
  const pathname = usePathname();

  const items = NAV_ITEMS.filter(
    (item) => !("adminOnly" in item && item.adminOnly) || showQualityLink,
  );

  const stackedWithFilters =
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/cost") ||
    pathname.startsWith("/dashboard/prompt-analytics");

  return (
    <DashboardFilterToolbarShell
      variant={stackedWithFilters ? "group-top" : "standalone"}
    >
      <div className="mr-1 flex items-center gap-2 pr-1">
        <LayoutGrid className="size-3.5 text-muted-foreground/70" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/70">
          Views
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {items.map(({ href, label, icon: Icon, ...rest }) => {
          const exact = "exact" in rest && rest.exact;
          const active = isNavItemActive(pathname, href, exact);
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
    </DashboardFilterToolbarShell>
  );
}
