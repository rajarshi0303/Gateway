"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  ENFORCEMENT_POLICIES,
  ENFORCEMENT_POLICY_LABELS,
  type BudgetSettings,
  type EnforcementPolicy,
} from "@/lib/validations/budget";
import type { CatalogModel } from "../routing-rules/create-rule-dialog";
import { saveBudget } from "./actions";

export function CostGovernanceForm({
  initialSettings,
  catalog,
}: {
  initialSettings: BudgetSettings;
  catalog: CatalogModel[];
}) {
  const [isPending, startTransition] = useTransition();

  const [enabled, setEnabled] = useState(initialSettings.enabled);
  const [limit, setLimit] = useState(
    initialSettings.monthly_limit_usd?.toString() ?? "100",
  );
  const [policy, setPolicy] = useState<EnforcementPolicy>(
    initialSettings.enforcement_policy,
  );
  const [thresholds, setThresholds] = useState<number[]>(
    initialSettings.alert_thresholds.length > 0
      ? [...initialSettings.alert_thresholds]
      : [80, 90, 100],
  );
  const [thresholdDraft, setThresholdDraft] = useState("");
  // Fallback model identified as "provider/model" so a single Select carries both.
  const [fallbackKey, setFallbackKey] = useState<string>(
    initialSettings.fallback_provider && initialSettings.fallback_model
      ? `${initialSettings.fallback_provider}/${initialSettings.fallback_model}`
      : "",
  );

  function addThreshold() {
    const n = Number(thresholdDraft);
    if (!Number.isInteger(n) || n < 1 || n > 100) {
      toast.error("Threshold must be a whole number between 1 and 100.");
      return;
    }
    setThresholds((prev) =>
      prev.includes(n) ? prev : [...prev, n].sort((a, b) => a - b),
    );
    setThresholdDraft("");
  }

  function removeThreshold(value: number) {
    setThresholds((prev) => prev.filter((t) => t !== value));
  }

  function handleSave() {
    let monthlyLimit: number | null = null;
    if (enabled) {
      const n = Number(limit);
      if (!Number.isFinite(n) || n <= 0) {
        toast.error("Monthly budget must be a positive number.");
        return;
      }
      monthlyLimit = n;
    } else if (limit.trim() !== "") {
      const n = Number(limit);
      monthlyLimit = Number.isFinite(n) && n > 0 ? n : null;
    }

    if (thresholds.length === 0) {
      toast.error("Add at least one alert threshold.");
      return;
    }

    let fallbackProvider: string | null = null;
    let fallbackModel: string | null = null;
    if (policy === "fallback_model") {
      if (!fallbackKey) {
        toast.error("Pick a fallback model for the Fallback Model policy.");
        return;
      }
      const slash = fallbackKey.indexOf("/");
      fallbackProvider = fallbackKey.slice(0, slash);
      fallbackModel = fallbackKey.slice(slash + 1);
    }

    startTransition(async () => {
      const result = await saveBudget({
        enabled,
        monthly_limit_usd: monthlyLimit,
        enforcement_policy: policy,
        alert_thresholds: thresholds,
        fallback_provider: fallbackProvider,
        fallback_model: fallbackModel,
      });
      if (result.ok) toast.success("Budget settings saved.");
      else toast.error(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Master toggle */}
      <Card>
        <CardContent className="flex items-center justify-between gap-4 py-1">
          <div>
            <p className="text-sm font-semibold text-foreground">Enable budget</p>
            <p className="text-sm text-muted-foreground">
              Master switch. When off, the gateway skips budget enforcement
              entirely — no blocking, rerouting, or alerts.
            </p>
          </div>
          <Switch
            checked={enabled}
            onCheckedChange={setEnabled}
            aria-label="Enable budget"
          />
        </CardContent>
      </Card>

      <div className={cn("flex flex-col gap-6", !enabled && "opacity-60")}>
        <Card>
          <CardHeader>
            <CardTitle>Monthly budget</CardTitle>
            <CardDescription>
              Maximum AI spend per calendar month (USD). Spend resets at the start
              of each month; historical usage is preserved.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-1.5">
            <label
              htmlFor="budget-limit"
              className="text-sm font-medium text-foreground"
            >
              Limit (USD)
            </label>
            <Input
              id="budget-limit"
              type="number"
              min={0}
              step="1"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              className="max-w-40"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Enforcement policy</CardTitle>
            <CardDescription>
              What the gateway does once the organization is over budget. The
              request that tips the budget over is always allowed; subsequent
              requests follow this policy.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Select
              value={policy}
              onValueChange={(v) => setPolicy(v as EnforcementPolicy)}
            >
              <SelectTrigger className="w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ENFORCEMENT_POLICIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {ENFORCEMENT_POLICY_LABELS[p]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">{POLICY_HELP[policy]}</p>

            {policy === "fallback_model" && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="budget-fallback"
                  className="text-sm font-medium text-foreground"
                >
                  Fallback model
                </label>
                <p className="text-xs text-muted-foreground">
                  Over-budget requests are routed here. Only models from providers
                  your organization has configured will be used.
                </p>
                {catalog.length > 0 ? (
                  <Select value={fallbackKey} onValueChange={setFallbackKey}>
                    <SelectTrigger className="mt-1 w-72">
                      <SelectValue placeholder="Select a model" />
                    </SelectTrigger>
                    <SelectContent>
                      {catalog.map((m) => (
                        <SelectItem
                          key={`${m.provider}/${m.model}`}
                          value={`${m.provider}/${m.model}`}
                        >
                          <span className="font-mono text-xs">{m.model}</span>
                          <span className="ml-2 text-xs text-muted-foreground">
                            {m.provider}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Model catalog unavailable.
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Alert thresholds</CardTitle>
            <CardDescription>
              Email organization admins when spend crosses these percentages of
              the monthly budget. Each threshold alerts once per billing period.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            <div className="flex gap-2">
              <Input
                value={thresholdDraft}
                onChange={(e) => setThresholdDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addThreshold();
                  }
                }}
                placeholder="Add a percentage (1–100)"
                type="number"
                min={1}
                max={100}
                className="max-w-56"
              />
              <Button
                type="button"
                variant="outline"
                onClick={addThreshold}
                disabled={thresholdDraft.trim().length === 0}
              >
                Add
              </Button>
            </div>
            {thresholds.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {thresholds.map((t) => (
                  <Badge
                    key={t}
                    variant="secondary"
                    className="gap-1 pr-1 font-normal"
                  >
                    {t}%
                    <button
                      type="button"
                      onClick={() => removeThreshold(t)}
                      aria-label={`Remove ${t}%`}
                      className="rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No thresholds — add at least one.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isPending}>
          {isPending ? "Saving…" : "Save budget settings"}
        </Button>
      </div>
    </div>
  );
}

const POLICY_HELP: Record<EnforcementPolicy, string> = {
  notify_only: "Requests continue normally. Alerts are still sent.",
  hard_stop: "Over-budget requests are blocked with 403 budget_exceeded.",
  fallback_model:
    "Over-budget requests are routed to the configured cheaper model. If it isn't available, the request is allowed (notify only).",
};
