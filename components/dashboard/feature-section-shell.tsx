"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DASHBOARD_SURFACE_CLASS } from "@/components/dashboard/surface";
import { cn } from "@/lib/utils";

export type FeatureSectionItem = {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  content: ReactNode;
  bare?: boolean;
  forceMount?: boolean;
  hideWhenInactive?: boolean;
  headerActions?: ReactNode;
  navBadge?: ReactNode;
};

export type FeatureSectionNav = "sidebar" | "top" | "auto";

type FeatureSectionShellProps = {
  sections: FeatureSectionItem[];
  defaultSection?: string;
  value?: string;
  onValueChange?: (id: string) => void;
  overview?: ReactNode;
  footer?: ReactNode;
  navAriaLabel: string;
  nav?: FeatureSectionNav;
  navAccent?: "default" | "brand";
};

function resolveNav(nav: FeatureSectionNav, count: number): "sidebar" | "top" {
  if (nav === "auto") return count <= 3 ? "top" : "sidebar";
  return nav;
}

function SidebarNavTrigger({
  item,
  accent,
}: {
  item: FeatureSectionItem;
  accent: "default" | "brand";
}) {
  const Icon = item.icon;
  const isBrand = accent === "brand";

  return (
    <TabsTrigger
      value={item.id}
      className={cn(
        "group flex h-[5.5rem] w-full min-w-0 max-w-full flex-none items-center gap-3.5 overflow-hidden border px-4 py-3.5 text-left whitespace-normal transition-all duration-200",
        DASHBOARD_SURFACE_CLASS,
        "rounded-lg hover:border-border hover:shadow-md",
        // Override TabsTrigger default active white fill.
        "data-[state=active]:text-foreground",
        isBrand
          ? "data-[state=active]:border-brand-border/50 data-[state=active]:bg-brand-subtle/35 data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-brand-border/15 dark:data-[state=active]:bg-brand-subtle/20"
          : "data-[state=active]:border-border/70 data-[state=active]:bg-muted/40 data-[state=active]:shadow-sm",
      )}
    >
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg border transition-all duration-200",
          "border-border/60 bg-muted/30 text-muted-foreground",
          "group-hover:border-border group-hover:bg-muted/45",
          isBrand
            ? "group-data-[state=active]:border-brand-border/50 group-data-[state=active]:bg-brand-subtle/45 group-data-[state=active]:text-brand-strong dark:group-data-[state=active]:text-brand"
            : "group-data-[state=active]:border-border/70 group-data-[state=active]:bg-background group-data-[state=active]:text-foreground",
        )}
      >
        <Icon className="size-[18px]" />
      </div>

      <div className="min-w-0 flex-1 overflow-hidden text-left">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold leading-snug tracking-tight text-foreground">
            {item.title}
          </p>
          {item.navBadge}
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {item.description}
        </p>
      </div>
    </TabsTrigger>
  );
}

function CompactNavTrigger({ item }: { item: FeatureSectionItem }) {
  const Icon = item.icon;
  return (
    <TabsTrigger
      value={item.id}
      className={cn(
        "inline-flex h-auto max-w-full shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2.5 text-left whitespace-normal shadow-sm transition-all duration-200",
        "border-border/50 bg-card text-foreground hover:border-border hover:bg-muted/30",
        "data-[state=active]:border-brand-border/50 data-[state=active]:bg-brand-subtle/35 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-brand-border/15",
      )}
    >
      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="text-xs font-medium tracking-tight">{item.title}</span>
      {item.navBadge}
    </TabsTrigger>
  );
}

function TopNavTrigger({ item }: { item: FeatureSectionItem }) {
  const Icon = item.icon;
  return (
    <TabsTrigger
      value={item.id}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-medium tracking-tight shadow-none transition-all duration-150",
        "text-muted-foreground hover:text-foreground",
        "data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm",
      )}
    >
      <Icon className="size-3.5 shrink-0 opacity-70" />
      {item.title}
      {item.navBadge}
    </TabsTrigger>
  );
}

function SectionPanel({
  item,
  children,
  showHeader,
}: {
  item: FeatureSectionItem;
  children: ReactNode;
  showHeader: boolean;
}) {
  const Icon = item.icon;

  if (!showHeader) {
    return <div className="flex min-w-0 flex-1 flex-col gap-6">{children}</div>;
  }

  const header = (
    <div className="flex flex-col gap-4 border-b border-border/40 pb-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-muted/35 text-muted-foreground">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 space-y-1">
          <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
            {item.title}
          </h2>
          <p className="text-sm leading-relaxed wrap-break-word text-muted-foreground">
            {item.description}
          </p>
        </div>
      </div>
      {item.headerActions ? (
        <div className="flex shrink-0 items-center gap-2">{item.headerActions}</div>
      ) : null}
    </div>
  );

  if (item.bare) {
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        {header}
        {children}
      </div>
    );
  }

  return (
    <Card className="dashboard-surface gap-0 rounded-xl border-border/50 py-0 shadow-sm">
      <CardHeader className="gap-4 border-b border-border/40 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-muted/35 text-muted-foreground">
            <Icon className="size-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-[15px] font-semibold tracking-tight">
              {item.title}
            </CardTitle>
            <CardDescription className="text-sm leading-relaxed wrap-break-word">
              {item.description}
            </CardDescription>
          </div>
        </div>
        {item.headerActions ? (
          <div className="flex shrink-0 items-center gap-2">{item.headerActions}</div>
        ) : null}
      </CardHeader>
      <CardContent className="pt-6">{children}</CardContent>
    </Card>
  );
}

function TopSectionIntro({ item }: { item: FeatureSectionItem }) {
  if (!item.description && !item.headerActions) return null;

  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      {item.description ? (
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          {item.description}
        </p>
      ) : (
        <div className="flex-1" />
      )}
      {item.headerActions ? (
        <div className="flex shrink-0 items-center gap-2">{item.headerActions}</div>
      ) : null}
    </div>
  );
}

export function FeatureSectionShell({
  sections,
  defaultSection,
  value,
  onValueChange,
  overview,
  footer,
  navAriaLabel,
  nav = "auto",
  navAccent = "default",
}: FeatureSectionShellProps) {
  const [internalSection, setInternalSection] = useState(
    defaultSection ?? sections[0]?.id ?? "",
  );
  const activeSection = value ?? internalSection;
  const setActiveSection = onValueChange ?? setInternalSection;

  const layout = resolveNav(nav, sections.length);

  const tabsClass =
    layout === "sidebar"
      ? "flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8"
      : "flex flex-col gap-0";

  return (
    <div className="flex flex-col gap-6">
      {overview}

      <Tabs
        value={activeSection}
        onValueChange={setActiveSection}
        className={tabsClass}
      >
        {layout === "sidebar" ? (
          <>
            <TabsList className="flex h-auto w-full min-w-0 justify-start gap-2 overflow-x-auto bg-transparent p-0 pb-1 lg:hidden">
              {sections.map((item) => (
                <CompactNavTrigger key={item.id} item={item} />
              ))}
            </TabsList>
            <div className="hidden shrink-0 lg:block lg:w-72 lg:min-w-72 lg:max-w-72">
              <TabsList
                aria-label={navAriaLabel}
                className="flex h-auto w-full flex-col gap-2.5 bg-transparent p-0"
              >
                {sections.map((item) => (
                  <SidebarNavTrigger
                    key={item.id}
                    item={item}
                    accent={navAccent}
                  />
                ))}
              </TabsList>
            </div>
          </>
        ) : (
          <TabsList
            aria-label={navAriaLabel}
            className="mb-5 flex h-auto w-full min-w-0 justify-start gap-1 overflow-x-auto rounded-xl border border-border/50 bg-muted/25 p-1"
          >
            {sections.map((item) => (
              <TopNavTrigger key={item.id} item={item} />
            ))}
          </TabsList>
        )}

        {sections.map((item) => (
          <TabsContent
            key={item.id}
            value={item.id}
            forceMount={item.forceMount ? true : undefined}
            className={cn(
              "mt-0 min-w-0 flex-1 basis-0 focus-visible:outline-none",
              item.hideWhenInactive ? "data-[state=inactive]:hidden" : undefined,
              item.bare
                ? "dashboard-surface rounded-xl border border-border/50 p-6 shadow-sm sm:p-8"
                : undefined,
            )}
          >
            {layout === "top" ? <TopSectionIntro item={item} /> : null}
            <SectionPanel item={item} showHeader={layout === "sidebar"}>
              {item.content}
            </SectionPanel>
          </TabsContent>
        ))}
      </Tabs>

      {footer}
    </div>
  );
}
