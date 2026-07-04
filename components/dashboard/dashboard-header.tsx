"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { CommandMenu } from "@/components/dashboard/command-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { getDashboardBreadcrumbs } from "@/lib/dashboard-nav";

type DashboardHeaderProps = {
  isAdmin: boolean;
};

export function DashboardHeader({ isAdmin }: DashboardHeaderProps) {
  const pathname = usePathname();
  const breadcrumbs = getDashboardBreadcrumbs(pathname);

  return (
    <header className="dashboard-header axion-shimmer-top z-20 flex h-(--dashboard-header-height) shrink-0 items-center gap-3 border-b border-border/50 bg-background px-3 sm:px-4">
      <SidebarTrigger className="shrink-0 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground" />

      <div className="hidden h-4 w-px bg-border/70 sm:block" aria-hidden />

      <nav
        aria-label="Breadcrumb"
        className="hidden min-w-0 flex-1 items-center gap-1 sm:flex"
      >
        {breadcrumbs.map((crumb, index) => {
          const isLast = index === breadcrumbs.length - 1;
          return (
            <span key={crumb.href} className="flex min-w-0 items-center gap-1">
              {index > 0 ? (
                <ChevronRight
                  className="size-3.5 shrink-0 text-muted-foreground/40"
                  aria-hidden
                />
              ) : null}
              {isLast ? (
                <span className="truncate text-sm font-medium text-foreground">
                  {crumb.label}
                </span>
              ) : (
                <Link
                  href={crumb.href}
                  className="truncate text-sm text-muted-foreground transition-colors hover:text-brand-strong"
                >
                  {crumb.label}
                </Link>
              )}
            </span>
          );
        })}
      </nav>

      <div className="flex min-w-0 flex-1 items-center gap-2 sm:hidden">
        <span className="truncate text-sm font-medium text-foreground">
          {breadcrumbs[breadcrumbs.length - 1]?.label ?? "Analytics"}
        </span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />
        <CommandMenu isAdmin={isAdmin} />
      </div>
    </header>
  );
}
