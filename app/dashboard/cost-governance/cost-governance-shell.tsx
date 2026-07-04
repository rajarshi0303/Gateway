"use client";

import { useCallback, useState } from "react";
import {
  Activity,
  BarChart3,
  CircleDollarSign,
  Calculator,
  Save,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type {
  BudgetAction,
  BudgetSettings,
  BudgetStatus,
  CostAnomaly,
} from "@/lib/validations/budget";
import type { CatalogModel } from "../routing-policies/types";
import { AlertsBillingPanel } from "./alerts-billing-panel";
import { BudgetOverviewPanel } from "./budget-overview-panel";
import { RecentAnomalies } from "./recent-anomalies";
import { WhatIfPanel } from "./what-if-panel";
import {
  CostGovernanceForm,
  type CostGovernanceSaveActions,
} from "./cost-governance-form";

type SectionId =
  | "configuration"
  | "budget-overview"
  | "alerts-billing"
  | "anomalies"
  | "what-if";

type NavItem = {
  id: SectionId;
  icon: LucideIcon;
  title: string;
  description: string;
};

const BARE_SECTIONS: SectionId[] = [
  "configuration",
  "budget-overview",
  "what-if",
  "anomalies",
  "alerts-billing",
];

const NAV_ITEMS: NavItem[] = [
  {
    id: "configuration",
    icon: CircleDollarSign,
    title: "Configuration",
    description:
      "Budget limits, alert thresholds, and over-budget enforcement policy.",
  },
  {
    id: "budget-overview",
    icon: BarChart3,
    title: "Budget & forecast",
    description:
      "Live spend, enforcement status, and projected month-end cost for this period.",
  },
  {
    id: "what-if",
    icon: Calculator,
    title: "What-if calculator",
    description:
      "Estimate what a feature's traffic would have cost on a different model, using your recorded usage. A directional estimate, not a quote — token counts are reused as-is across models.",
  },
  {
    id: "anomalies",
    icon: TriangleAlert,
    title: "Anomaly detection",
    description:
      "Flag days whose spend spikes above your typical daily average, and review detected anomalies.",
  },
  {
    id: "alerts-billing",
    icon: Activity,
    title: "Alerts & billing",
    description:
      "Threshold alerts, enforcement events, and historical spend by billing period.",
  },
];

function DisabledSectionNotice({ children }: { children: React.ReactNode }) {
  return (
    <Card className="rounded-lg border-dashed bg-muted/20 py-0 shadow-none">
      <CardContent className="px-5 py-10 text-center">
        <p className="text-sm font-medium text-foreground">
          Budget enforcement is off
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
          {children}
        </p>
      </CardContent>
    </Card>
  );
}

function SectionHeaderActions({
  section,
  enabled,
  saveActions,
}: {
  section: SectionId;
  enabled: boolean;
  saveActions: CostGovernanceSaveActions | null;
}) {
  if (section === "configuration" && saveActions) {
    return (
      <>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={saveActions.isPending || !saveActions.hasChanges}
          className="h-8 text-xs"
          onClick={saveActions.onReset}
        >
          Reset
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={saveActions.isPending || !saveActions.hasChanges}
          className="h-8 gap-1.5 text-xs"
          onClick={saveActions.onSave}
        >
          {saveActions.isPending ? (
            <>
              <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Saving…
            </>
          ) : (
            <>
              <Save className="size-3.5" />
              Save
            </>
          )}
        </Button>
      </>
    );
  }

  if (section === "budget-overview" && enabled) {
    return (
      <>
        <Badge
          variant="outline"
          className="border-emerald-200/60 bg-emerald-50 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
        >
          Live
        </Badge>
        <Badge
          variant="outline"
          className="border-brand-border/50 bg-brand-subtle/60 text-[10px] font-semibold text-brand-strong"
        >
          Daily
        </Badge>
      </>
    );
  }

  return null;
}

function NavTrigger({ item, compact }: { item: NavItem; compact?: boolean }) {
  const Icon = item.icon;

  if (compact) {
    return (
      <TabsTrigger
        value={item.id}
        className={cn(
          "inline-flex h-auto max-w-full shrink-0 gap-2 rounded-lg border px-3 py-2 text-left whitespace-normal shadow-none",
          "bg-card text-foreground hover:bg-muted/30",
          "data-[state=active]:border-border/80 data-[state=active]:bg-muted/60 data-[state=active]:text-foreground data-[state=active]:shadow-none",
        )}
      >
        <Icon className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="text-xs font-medium">{item.title}</span>
      </TabsTrigger>
    );
  }

  return (
    <TabsTrigger
      value={item.id}
      className={cn(
        "group flex h-auto w-full min-w-0 max-w-full flex-none items-start gap-3 overflow-hidden rounded-lg border px-4 py-3.5 text-left whitespace-normal shadow-none",
        "bg-card text-foreground hover:border-border/70 hover:bg-muted/20",
        "data-[state=active]:border-border/80 data-[state=active]:bg-muted/50 data-[state=active]:text-foreground data-[state=active]:shadow-sm",
      )}
    >
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors",
          "border-border/50 bg-muted/30 text-muted-foreground",
          "group-data-[state=active]:border-border/70 group-data-[state=active]:bg-background group-data-[state=active]:text-foreground",
        )}
      >
        <Icon className="size-3.5" />
      </div>
      <div className="min-w-0 flex-1 overflow-hidden text-left">
        <p className="text-sm font-semibold leading-snug">{item.title}</p>
        <p className="mt-0.5 text-xs leading-relaxed wrap-break-word text-muted-foreground">
          {item.description}
        </p>
      </div>
    </TabsTrigger>
  );
}

function SectionPanel({
  item,
  actions,
  children,
  bare = false,
}: {
  item: NavItem;
  actions?: React.ReactNode;
  children: React.ReactNode;
  bare?: boolean;
}) {
  const Icon = item.icon;

  const header = (
    <div className="flex flex-col gap-4 border-b border-border/50 pb-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            {item.title}
          </h2>
          <p className="text-sm leading-relaxed wrap-break-word text-muted-foreground">
            {item.description}
          </p>
        </div>
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );

  if (bare) {
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        {header}
        {children}
      </div>
    );
  }

  return (
    <Card className="rounded-lg gap-0 py-0 shadow-sm">
      <CardHeader className="gap-4 border-b border-border/50 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground">
            <Icon className="size-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-base font-semibold tracking-tight">
              {item.title}
            </CardTitle>
            <CardDescription className="text-sm leading-relaxed wrap-break-word">
              {item.description}
            </CardDescription>
          </div>
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </CardHeader>
      <CardContent className="pt-6">{children}</CardContent>
    </Card>
  );
}

export function CostGovernanceShell({
  settings,
  status,
  recentActions,
  recentAnomalies,
  catalog,
}: {
  settings: BudgetSettings;
  status: BudgetStatus;
  recentActions: BudgetAction[];
  recentAnomalies: CostAnomaly[];
  catalog: CatalogModel[];
}) {
  const enabled = settings.enabled;
  const [activeSection, setActiveSection] = useState<SectionId>("configuration");
  const [saveActions, setSaveActions] =
    useState<CostGovernanceSaveActions | null>(null);

  const handleSaveActionsChange = useCallback(
    (actions: CostGovernanceSaveActions | null) => {
      setSaveActions(actions);
    },
    [],
  );

  function renderSectionContent(section: SectionId) {
    switch (section) {
      case "configuration":
        return (
          <CostGovernanceForm
            initialSettings={settings}
            catalog={catalog}
            hideStickyFooter
            onSaveActionsChange={handleSaveActionsChange}
          />
        );
      case "budget-overview":
        return enabled ? (
          <BudgetOverviewPanel status={status} enabled={enabled} />
        ) : (
          <DisabledSectionNotice>
            Enable budget enforcement in Configuration to track live spend,
            view usage percentages, and see daily spend projections.
          </DisabledSectionNotice>
        );
      case "alerts-billing":
        return (
          <AlertsBillingPanel
            recentActions={recentActions}
            enabled={enabled}
          />
        );
      case "anomalies":
        return <RecentAnomalies anomalies={recentAnomalies} embedded />;
      case "what-if":
        return <WhatIfPanel catalog={catalog} />;
      default:
        return null;
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Tabs
        value={activeSection}
        onValueChange={(value) => setActiveSection(value as SectionId)}
        className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8"
      >
        {/* Mobile navigation */}
        <TabsList className="flex h-auto w-full min-w-0 justify-start gap-2 overflow-x-auto bg-transparent p-0 pb-1 lg:hidden">
          {NAV_ITEMS.map((item) => (
            <NavTrigger key={item.id} item={item} compact />
          ))}
        </TabsList>

        {/* Desktop navigation — fixed width so text wraps inside cards */}
        <div className="hidden shrink-0 lg:block lg:w-72 lg:min-w-72 lg:max-w-72">
          <TabsList
            aria-label="Cost governance sections"
            className="flex h-auto w-full flex-col gap-2 bg-transparent p-0"
          >
            {NAV_ITEMS.map((item) => (
              <NavTrigger key={item.id} item={item} />
            ))}
          </TabsList>
        </div>

        {NAV_ITEMS.map((item) => (
          <TabsContent
            key={item.id}
            value={item.id}
            className={cn(
              "mt-0 min-w-0 flex-1 basis-0 focus-visible:outline-none",
              BARE_SECTIONS.includes(item.id)
                ? "rounded-lg border border-border/60 bg-card p-6 shadow-sm sm:p-8"
                : undefined,
            )}
          >
            <SectionPanel
              item={item}
              bare={BARE_SECTIONS.includes(item.id)}
              actions={
                <SectionHeaderActions
                  section={item.id}
                  enabled={enabled}
                  saveActions={saveActions}
                />
              }
            >
              {renderSectionContent(item.id)}
            </SectionPanel>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
