"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { CommandMenu } from "@/components/dashboard/command-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { getDashboardBreadcrumbs } from "@/lib/dashboard-nav";
import { cn } from "@/lib/utils";

type DashboardHeaderProps = {
  isAdmin: boolean;
};

export function DashboardHeader({ isAdmin }: DashboardHeaderProps) {
  const pathname = usePathname();
  const breadcrumbs = getDashboardBreadcrumbs(pathname);

  return (
    <header className="dashboard-header z-20 flex h-(--dashboard-header-height) shrink-0 items-center gap-3 border-b border-border/40 bg-background/80 px-3 backdrop-blur-md supports-backdrop-filter:bg-background/65 sm:px-4">
      <SidebarTrigger className="size-8 shrink-0 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground" />

      <div className="hidden h-4 w-px bg-border/60 sm:block" aria-hidden />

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
                  className="size-3.5 shrink-0 text-muted-foreground/35"
                  aria-hidden
                />
              ) : null}
              {isLast ? (
                <span className="truncate text-sm font-medium tracking-tight text-foreground">
                  {crumb.label}
                </span>
              ) : (
                <Link
                  href={crumb.href}
                  className={cn(
                    "truncate text-sm text-muted-foreground transition-colors",
                    "hover:text-foreground",
                  )}
                >
                  {crumb.label}
                </Link>
              )}
            </span>
          );
        })}
      </nav>

      <div className="flex min-w-0 flex-1 items-center gap-2 sm:hidden">
        <span className="truncate text-sm font-medium tracking-tight text-foreground">
          {breadcrumbs[breadcrumbs.length - 1]?.label ?? "Analytics"}
        </span>
      </div>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <ThemeToggle />
        <CommandMenu isAdmin={isAdmin} />
      </div>
    </header>
  );
}
