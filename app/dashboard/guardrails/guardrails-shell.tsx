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
import {
  GuardrailsOverview,
} from "./guardrails-overview";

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
      "Master engine toggle, PII screening, injection detection, keywords, custom regex rules, token limits, and content moderation.",
  },
  {
    id: "violations",
    icon: ScrollText,
    title: "Violations",
    description:
      "Recent guardrail actions across API traffic — metadata only, never raw matched content.",
  },
  {
    id: "simulator",
    icon: FlaskConical,
    title: "Simulator",
    description:
      "Paste a prompt to see how your saved guardrails would judge it — a dry run that never hits a provider or records a violation.",
  },
];


function defaultTab(
  settings: GuardrailSettings,
  stats: GuardrailViolationStats,
): TabId {
  if (settings.enabled && stats.today > 0) {
    return "violations";
  }
  return "configuration";
}

function TabTriggerButton({
  item,
  badge,
}: {
  item: TabItem;
  badge?: React.ReactNode;
}) {
  const Icon = item.icon;

  return (
    <TabsTrigger
      value={item.id}
      className={cn(
        "group relative flex h-auto min-h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-transparent px-3 py-2 text-left shadow-none sm:flex-none sm:justify-start sm:px-4",
        "text-muted-foreground transition-all duration-200",
        "hover:bg-background/60 hover:text-foreground",
        "data-[state=active]:border-border/70 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm",
      )}
    >
      <Icon className="size-3.5 shrink-0 opacity-70 transition-opacity group-data-[state=active]:opacity-100" />
      <span className="text-xs font-semibold tracking-tight sm:text-[13px]">
        {item.title}
      </span>
      {badge}
    </TabsTrigger>
  );
}

function SectionHeader({
  item,
  actions,
}: {
  item: TabItem;
  actions?: React.ReactNode;
}) {
  const Icon = item.icon;

  return (
    <div className="flex flex-col gap-4 border-b border-border/50 pb-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            {item.title}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {item.description}
          </p>
        </div>
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

function ConfigurationActions({
  saveActions,
}: {
  saveActions: GuardrailsSaveActions | null;
}) {
  if (!saveActions) return null;

  return (
    <>
      {saveActions.hasChanges ? (
        <Badge
          variant="outline"
          className="hidden border-amber-200/60 bg-amber-50 text-[10px] font-semibold text-amber-700 sm:inline-flex dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-400"
        >
          Unsaved
        </Badge>
      ) : (
        <Badge
          variant="outline"
          className="hidden border-emerald-200/60 bg-emerald-50 text-[10px] font-semibold text-emerald-700 sm:inline-flex dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
        >
          <CheckCircle2 className="mr-1 size-3" />
          Saved
        </Badge>
      )}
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

  const configurationItem = TAB_ITEMS[0];
  const violationsItem = TAB_ITEMS[1];
  const simulatorItem = TAB_ITEMS[2];

  return (
    <div className="flex flex-col gap-6">
      <GuardrailsOverview settings={settings} stats={stats} />

      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as TabId)}
        className="flex flex-col gap-0"
      >
        <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
          <div className="border-b border-border/50 bg-linear-to-b from-muted/30 to-muted/10 px-3 py-2.5 sm:px-4">
            <TabsList className="flex h-auto w-full gap-1.5 bg-transparent p-0 sm:w-fit">
              <TabTriggerButton item={configurationItem} />
              <TabTriggerButton
                item={violationsItem}
                badge={
                  stats.total > 0 ? (
                    <span className="rounded-full border border-border/60 bg-muted/60 px-1.5 py-px text-[10px] font-semibold tabular-nums text-muted-foreground group-data-[state=active]:border-border group-data-[state=active]:bg-muted group-data-[state=active]:text-foreground">
                      {stats.total}
                    </span>
                  ) : null
                }
              />
              <TabTriggerButton item={simulatorItem} />
            </TabsList>
          </div>

          <TabsContent
            value="configuration"
            forceMount
            className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden"
          >
            <div className="flex flex-col gap-6 p-5 sm:p-6 lg:p-8">
              <SectionHeader
                item={configurationItem}
                actions={
                  <ConfigurationActions saveActions={saveActions} />
                }
              />
              <GuardrailsForm
                initialSettings={settings}
                hideStickyFooter
                onSaveActionsChange={handleSaveActionsChange}
              />
            </div>
          </TabsContent>

          <TabsContent
            value="violations"
            className="mt-0 focus-visible:outline-none"
          >
            <div className="flex flex-col gap-6 p-5 sm:p-6 lg:p-8">
              <SectionHeader
                item={violationsItem}
                actions={
                  stats.total > 0 ? (
                    <Badge
                      variant="outline"
                      className="border-border/60 bg-muted/40 text-[10px] font-semibold text-muted-foreground"
                    >
                      {stats.total} total
                    </Badge>
                  ) : null
                }
              />
              <GuardrailViolationsTable />
            </div>
          </TabsContent>

          <TabsContent
            value="simulator"
            className="mt-0 focus-visible:outline-none"
          >
            <div className="flex flex-col gap-6 p-5 sm:p-6 lg:p-8">
              <SectionHeader item={simulatorItem} />
              <GuardrailsSimulator />
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
