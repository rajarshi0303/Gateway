import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bell,
  CircleDollarSign,
  ShieldAlert,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  ENFORCEMENT_POLICY_LABELS,
  type BudgetAction,
  type BudgetSettings,
  type BudgetStatus,
} from "@/lib/validations/budget";

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

function spendTone(status: BudgetStatus): "ok" | "warning" | "critical" {
  const pct = status.usagePercent ?? 0;
  if (status.overBudget) return "critical";
  if (pct >= 80) return "warning";
  return "ok";
}

export function headerBadge(
  settings: BudgetSettings,
  status: BudgetStatus,
): { label: string; variant?: "live" } {
  if (!settings.enabled) return { label: "Enforcement off" };
  const pct = status.usagePercent ?? 0;
  if (status.overBudget) {
    return { label: "Over budget", variant: "live" };
  }
  if (pct >= 80) {
    return { label: `${Math.round(pct)}% used · monitoring`, variant: "live" };
  }
  return {
    label: `${Math.round(pct)}% used · ${ENFORCEMENT_POLICY_LABELS[settings.enforcement_policy]}`,
    variant: "live",
  };
}

export function CostGovernanceSetupBanner() {
  return (
    <Card className="rounded-lg gap-0 py-0 shadow-sm">
      <CardContent className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400">
            <CircleDollarSign className="size-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-sm">
              Enable budget enforcement to protect spend at scale
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed">
              Without enforcement, every request passes through unchecked — no
              monthly caps, threshold alerts, or over-budget policies are applied.
            </CardDescription>
          </div>
        </div>
        <Badge
          variant="outline"
          className="shrink-0 gap-2 border-dashed px-3 py-1.5 text-xs font-medium text-muted-foreground"
        >
          <span className="size-1.5 rounded-full bg-amber-500" />
          Enforcement inactive
        </Badge>
      </CardContent>
    </Card>
  );
}

export function CostGovernanceOverview({
  settings,
  status,
  recentActions,
}: {
  settings: BudgetSettings;
  status: BudgetStatus;
  recentActions: BudgetAction[];
}) {
  const enabled = settings.enabled;
  const pct = status.usagePercent ?? 0;
  const tone = enabled ? spendTone(status) : "ok";
  const alertsThisPeriod = recentActions.filter((a) =>
    a.action.includes("alert"),
  ).length;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        size="compact"
        accent="amber"
        label="Current spend"
        value={enabled ? usd(status.spendUsd) : "—"}
        icon={Wallet}
        hint={
          enabled
            ? `Period started ${formatPeriodStart(status.periodStart)}`
            : "Enable enforcement to track live spend"
        }
        status={enabled ? tone : "ok"}
        delta={
          enabled
            ? status.overBudget
              ? { label: "Over limit", tone: "bad" }
              : pct >= 80
                ? { label: `${Math.round(pct)}% used`, tone: "neutral" }
                : { label: `${Math.round(pct)}% used`, tone: "good" }
            : { label: "Off", tone: "neutral" }
        }
      />
      <StatCard
        size="compact"
        accent="emerald"
        label="Monthly budget"
        value={
          settings.monthly_limit_usd != null
            ? usd(settings.monthly_limit_usd)
            : "Not set"
        }
        icon={CircleDollarSign}
        hint="Resets on the 1st of each calendar month"
        delta={
          enabled
            ? { label: "Active", tone: "good" }
            : { label: "Inactive", tone: "neutral" }
        }
      />
      <StatCard
        size="compact"
        accent="violet"
        label="Enforcement"
        value={ENFORCEMENT_POLICY_LABELS[settings.enforcement_policy]}
        icon={ShieldAlert}
        hint="What happens once the organization exceeds budget"
        status={
          enabled && settings.enforcement_policy !== "notify_only"
            ? "warning"
            : "ok"
        }
      />
      <StatCard
        size="compact"
        accent="sky"
        label="Alert thresholds"
        value={String(settings.alert_thresholds.length)}
        icon={Bell}
        hint={
          settings.alert_thresholds.length > 0
            ? `${settings.alert_thresholds.join("%, ")}% configured`
            : "Add at least one threshold"
        }
        delta={
          alertsThisPeriod > 0
            ? { label: `${alertsThisPeriod} fired`, tone: "neutral" }
            : enabled
              ? { label: "None fired", tone: "good" }
              : undefined
        }
      />
    </div>
  );
}

const PIPELINE_STEPS = [
  {
    label: "Incoming request",
    detail: "API key auth",
    tone: "neutral" as const,
  },
  {
    label: "Guardrails",
    detail: "Safety · privacy · caps",
    tone: "blue" as const,
  },
  {
    label: "Budget check",
    detail: "Spend · alerts · policy",
    tone: "brand" as const,
  },
  {
    label: "Routing",
    detail: "Rules & goals",
    tone: "neutral" as const,
  },
  {
    label: "Provider",
    detail: "OpenAI · Anthropic",
    tone: "neutral" as const,
  },
] as const;

const TONE_STYLES = {
  neutral: {
    node: "border-border/70 bg-muted/40 text-muted-foreground",
    label: "text-foreground",
  },
  blue: {
    node: "border-blue-200/70 bg-blue-50/80 text-blue-700 dark:border-blue-800/50 dark:bg-blue-950/30 dark:text-blue-400",
    label: "text-blue-800 dark:text-blue-300",
  },
  brand: {
    node: "border-brand-border/60 bg-brand-subtle/50 text-brand-strong",
    label: "text-brand-strong",
  },
};

export function CostGovernancePipeline() {
  return (
    <div className="overflow-hidden rounded-lg border border-border/60 bg-card shadow-sm">
      <div className="border-b border-border/50 bg-muted/20 px-5 py-3.5">
        <p className="text-xs font-semibold text-foreground">
          Cost enforcement pipeline
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Budget checks run after guardrails and before routing — spend is
          tracked per organization for the current calendar month.
        </p>
      </div>

      <div className="overflow-x-auto px-5 py-5">
        <div className="flex min-w-[640px] items-center gap-1">
          {PIPELINE_STEPS.map((step, i) => {
            const styles = TONE_STYLES[step.tone];
            const isLast = i === PIPELINE_STEPS.length - 1;
            return (
              <div key={step.label} className="flex flex-1 items-center gap-1">
                <div
                  className={cn(
                    "flex min-w-0 flex-1 flex-col gap-1 rounded-lg border px-3 py-2.5 transition-colors",
                    styles.node,
                  )}
                >
                  <span
                    className={cn(
                      "truncate text-[11px] font-semibold",
                      styles.label,
                    )}
                  >
                    {step.label}
                  </span>
                  <span className="truncate text-[10px] leading-snug opacity-80">
                    {step.detail}
                  </span>
                </div>
                {!isLast ? (
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground/50" />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 bg-muted/10 px-5 py-3">
        <div className="flex items-center gap-2">
          <Activity className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="text-[11px] text-muted-foreground">
            Threshold alerts fire once per billing period
          </span>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground transition-colors hover:text-brand-strong"
        >
          View dashboard analytics
          <TrendingUp className="size-3" />
        </Link>
      </div>
    </div>
  );
}

function formatPeriodStart(iso: string): string {
  if (!iso) return "this month";
  const [year, month] = iso.split("-");
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const idx = Number(month) - 1;
  const name = idx >= 0 && idx < 12 ? months[idx] : month;
  return `${name} ${year}`;
}
