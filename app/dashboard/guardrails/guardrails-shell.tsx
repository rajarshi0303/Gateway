"use client";

import { useCallback, useMemo, useState } from "react";
import {
  CheckCircle2,
  FlaskConical,
  Save,
  ScrollText,
  Settings2,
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
  GuardrailSettings,
  GuardrailViolationStats,
} from "@/lib/validations/guardrails";
import {
  GuardrailsForm,
  type GuardrailsSaveActions,
} from "./guardrails-form";
import { GuardrailViolationsTable } from "./violations-table";
import { GuardrailsSimulator } from "./guardrails-simulator";
import { GuardrailsOverview } from "./guardrails-overview";

type TabId = "configuration" | "violations" | "simulator";

type TabItem = {
  id: TabId;
  icon: LucideIcon;
  title: string;
  description: string;
};

const TAB_ITEMS: TabItem[] = [
  {
    id: "configuration",
    icon: Settings2,
    title: "Configuration",
    description:
      "Enable the engine and configure screening policies — PII, injection, keywords, token limits, moderation, and custom regex.",
  },
  {
    id: "simulator",
    icon: FlaskConical,
    title: "Simulator",
    description:
      "Paste a prompt to see how your saved guardrails would judge it — a dry run that never hits a provider or records a violation.",
  },
  {
    id: "violations",
    icon: ScrollText,
    title: "Violations",
    description:
      "Recent guardrail actions across API traffic — metadata only, never raw matched content.",
  },
];

const BARE_SECTIONS: TabId[] = ["configuration"];

function defaultTab(
  settings: GuardrailSettings,
  stats: GuardrailViolationStats,
): TabId {
  if (settings.enabled && stats.today > 0) {
    return "violations";
  }
  return "configuration";
}

function NavTrigger({
  item,
  badge,
  compact,
}: {
  item: TabItem;
  badge?: React.ReactNode;
  compact?: boolean;
}) {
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
        {badge}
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
        "transition-all duration-200",
      )}
    >
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
          "border-border/50 bg-muted/30 text-muted-foreground",
          "group-data-[state=active]:border-brand-border/50 group-data-[state=active]:bg-brand-subtle/40 group-data-[state=active]:text-brand-strong",
        )}
      >
        <Icon className="size-3.5" />
      </div>
      <div className="min-w-0 flex-1 overflow-hidden text-left">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold leading-snug">{item.title}</p>
          {badge}
        </div>
        <p className="mt-0.5 text-xs leading-relaxed wrap-break-word text-muted-foreground">
          {item.description}
        </p>
      </div>
    </TabsTrigger>
  );
}

function ConfigurationActions({
  saveActions,
}: {
  saveActions: GuardrailsSaveActions | null;
}) {
  if (!saveActions) return null;

  return (
    <div className="flex items-center gap-2">
      {saveActions.hasChanges ? (
        <Badge
          variant="outline"
          className="hidden border-amber-200/60 bg-amber-50 text-[10px] font-semibold text-amber-700 sm:inline-flex dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-400"
        >
          <span className="mr-1.5 size-1.5 animate-pulse rounded-full bg-amber-500" />
          Unsaved changes
        </Badge>
      ) : (
        <Badge
          variant="outline"
          className="hidden border-emerald-200/60 bg-emerald-50 text-[10px] font-semibold text-emerald-700 sm:inline-flex dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
        >
          <CheckCircle2 className="mr-1 size-3" />
          Up to date
        </Badge>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={saveActions.isPending || !saveActions.hasChanges}
        className="h-8 text-xs transition-all duration-200 hover:bg-muted/50"
        onClick={saveActions.onReset}
      >
        Reset
      </Button>
      <Button
        type="button"
        size="sm"
        disabled={saveActions.isPending || !saveActions.hasChanges}
        className={cn(
          "h-8 gap-1.5 text-xs transition-all duration-200",
          saveActions.hasChanges && "shadow-sm shadow-brand-border/20",
        )}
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
            Save changes
          </>
        )}
      </Button>
    </div>
  );
}

function SectionPanel({
  item,
  actions,
  children,
  bare = false,
}: {
  item: TabItem;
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
      <div className="flex min-w-0 flex-1 flex-col gap-7 animate-in fade-in-0 duration-300">
        {header}
        {children}
      </div>
    );
  }

  return (
    <Card className="axion-card gap-0 rounded-xl border-border/60 py-0 shadow-sm">
      <CardHeader className="gap-4 border-b border-border/50 px-6 pt-6 pb-5 sm:flex-row sm:items-start sm:justify-between">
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
      <CardContent className="px-6 py-6 animate-in fade-in-0 duration-300">
        {children}
      </CardContent>
    </Card>
  );
}

export function GuardrailsShell({
  settings,
  stats,
}: {
  settings: GuardrailSettings;
  stats: GuardrailViolationStats;
}) {
  const initialTab = useMemo(
    () => defaultTab(settings, stats),
    [settings, stats],
  );
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [saveActions, setSaveActions] = useState<GuardrailsSaveActions | null>(
    null,
  );

  const handleSaveActionsChange = useCallback(
    (actions: GuardrailsSaveActions | null) => {
      setSaveActions(actions);
    },
    [],
  );

  const violationsBadge =
    stats.total > 0 ? (
      <span className="rounded-full border border-border/60 bg-muted/60 px-1.5 py-px text-[10px] font-semibold tabular-nums text-muted-foreground group-data-[state=active]:border-brand-border/40 group-data-[state=active]:bg-brand-subtle/50 group-data-[state=active]:text-brand-strong">
        {stats.total}
      </span>
    ) : null;

  function renderSectionContent(tabId: TabId) {
    switch (tabId) {
      case "configuration":
        return (
          <GuardrailsForm
            initialSettings={settings}
            hideStickyFooter
            onSaveActionsChange={handleSaveActionsChange}
          />
        );
      case "violations":
        return <GuardrailViolationsTable />;
      case "simulator":
        return <GuardrailsSimulator settings={settings} />;
      default:
        return null;
    }
  }

  function sectionActions(tabId: TabId) {
    if (tabId === "configuration") {
      return <ConfigurationActions saveActions={saveActions} />;
    }
    if (tabId === "violations" && stats.total > 0) {
      return (
        <Badge
          variant="outline"
          className="border-border/60 bg-muted/40 text-[10px] font-semibold text-muted-foreground"
        >
          {stats.total} total
        </Badge>
      );
    }
    return null;
  }

  return (
    <div className="flex flex-col gap-6">
      <GuardrailsOverview settings={settings} stats={stats} />

      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as TabId)}
        className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8"
      >
        {/* Mobile navigation */}
        <TabsList className="flex h-auto w-full min-w-0 justify-start gap-2 overflow-x-auto bg-transparent p-0 pb-1 lg:hidden">
          {TAB_ITEMS.map((item) => (
            <NavTrigger
              key={item.id}
              item={item}
              compact
              badge={item.id === "violations" ? violationsBadge : undefined}
            />
          ))}
        </TabsList>

        {/* Desktop sidebar navigation */}
        <div className="hidden shrink-0 lg:block lg:w-72 lg:min-w-72 lg:max-w-72">
          <TabsList
            aria-label="Guardrails sections"
            className="flex h-auto w-full flex-col gap-2 bg-transparent p-0"
          >
            {TAB_ITEMS.map((item) => (
              <NavTrigger
                key={item.id}
                item={item}
                badge={item.id === "violations" ? violationsBadge : undefined}
              />
            ))}
          </TabsList>
        </div>

        {TAB_ITEMS.map((item) => (
          <TabsContent
            key={item.id}
            value={item.id}
            forceMount={item.id === "configuration" ? true : undefined}
            className={cn(
              "mt-0 min-w-0 flex-1 basis-0 focus-visible:outline-none",
              item.id === "configuration"
                ? "data-[state=inactive]:hidden"
                : undefined,
              BARE_SECTIONS.includes(item.id)
                ? "rounded-2xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm sm:p-8"
                : undefined,
            )}
          >
            <SectionPanel
              item={item}
              bare={BARE_SECTIONS.includes(item.id)}
              actions={sectionActions(item.id)}
            >
              {renderSectionContent(item.id)}
            </SectionPanel>
          </TabsContent>
        ))}
      </Tabs>

      {activeTab === "configuration" && saveActions?.hasChanges ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-brand-border/40 bg-background/95 px-4 py-3 shadow-lg backdrop-blur-md sm:hidden">
          <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="size-2 animate-pulse rounded-full bg-brand" />
              <span className="text-xs font-medium text-muted-foreground">
                Unsaved changes
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={saveActions.isPending}
                className="h-8 text-xs"
                onClick={saveActions.onReset}
              >
                Reset
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={saveActions.isPending}
                className="h-8 gap-1.5 text-xs"
                onClick={saveActions.onSave}
              >
                {saveActions.isPending ? (
                  <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <>
                    <Save className="size-3.5" />
                    Save
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
