"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowRight,
  Fingerprint,
  Hash,
  Play,
  Regex,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  Sparkles,
  TextSearch,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  GUARDRAIL_TYPE_LABELS,
  simulationResponseSchema,
  type SimulationResult,
} from "@/lib/validations/guardrails";
import { GovernanceStatusPill } from "../cost-governance/governance-table-primitives";

const GUARDRAIL_ICON: Record<string, LucideIcon> = {
  pii: Fingerprint,
  prompt_injection: ShieldAlert,
  keyword_blocking: TextSearch,
  max_input_tokens: Hash,
  content_moderation: ShieldBan,
  custom_regex: Regex,
};

type Tone = "success" | "warning" | "danger" | "neutral" | "info";

function statusPill(status: string): { label: string; tone: Tone } {
  switch (status) {
    case "pass":
      return { label: "Passed", tone: "success" };
    case "block":
      return { label: "Blocked", tone: "danger" };
    case "mask":
      return { label: "Masked", tone: "warning" };
    case "warn":
      return { label: "Warning", tone: "warning" };
    case "detect":
      return { label: "Detected", tone: "info" };
    default:
      return {
        label: status.charAt(0).toUpperCase() + status.slice(1),
        tone: "neutral",
      };
  }
}

function guardrailLabel(type: string): string {
  return GUARDRAIL_TYPE_LABELS[type] ?? type.replace(/_/g, " ");
}

async function runSimulation(prompt: string): Promise<SimulationResult> {
  const res = await fetch("/api/guardrails/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
    cache: "no-store",
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      (body as { error?: string } | null)?.error ?? "Failed to run the simulation.",
    );
  }
  const parsed = simulationResponseSchema.safeParse(body);
  if (!parsed.success) {
    throw new Error("Unexpected response from the simulation.");
  }
  return parsed.data.data;
}

function PlaceholderPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-muted/15 px-6 py-10 text-center">
      <div className="flex size-11 items-center justify-center rounded-xl border border-border/50 bg-muted/40">
        <Sparkles className="size-4 text-muted-foreground" />
      </div>
      <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {children}
      </p>
    </div>
  );
}

export function GuardrailsSimulator() {
  const [prompt, setPrompt] = React.useState("");

  const mutation = useMutation({
    mutationFn: runSimulation,
  });

  const canRun = prompt.trim().length > 0 && !mutation.isPending;

  function handleRun() {
    if (!canRun) return;
    mutation.mutate(prompt);
  }

  const result = mutation.data;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-8">
      {/* Input panel */}
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand-border/40 bg-brand-subtle/30">
            <Play className="size-4 text-brand-strong" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-foreground">
              Test a prompt
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Dry-run evaluation against your saved policy. Nothing is sent to a
              provider, logged, or recorded as a violation.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") handleRun();
            }}
            placeholder="Paste a prompt to test against your guardrails…"
            rows={8}
            className="min-h-[180px] resize-y rounded-xl border-border/70 bg-background/80 font-mono text-sm leading-relaxed shadow-sm transition-shadow duration-200 focus-visible:shadow-md"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-muted-foreground">
              <kbd className="rounded border border-border/60 bg-muted/50 px-1 py-px font-mono text-[10px]">
                ⌘
              </kbd>{" "}
              +{" "}
              <kbd className="rounded border border-border/60 bg-muted/50 px-1 py-px font-mono text-[10px]">
                Enter
              </kbd>{" "}
              to run
            </span>
            <Button
              type="button"
              size="sm"
              disabled={!canRun}
              onClick={handleRun}
              className="gap-1.5 transition-all duration-200"
            >
              {mutation.isPending ? (
                <>
                  <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Running…
                </>
              ) : (
                <>
                  Run simulation
                  <ArrowRight className="size-3.5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Results panel */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Results
          </p>
          {result?.engineEnabled ? (
            <span className="text-[10px] font-medium text-muted-foreground">
              {result.results.length} guardrail
              {result.results.length !== 1 ? "s" : ""} evaluated
            </span>
          ) : null}
        </div>

        {mutation.isPending ? (
          <ResultSkeleton />
        ) : mutation.isError ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-8 text-center text-sm text-destructive">
            {(mutation.error as Error)?.message ?? "Couldn't run the simulation."}
          </div>
        ) : result ? (
          result.engineEnabled ? (
            <SimulationResultView result={result} />
          ) : (
            <PlaceholderPanel>
              The guardrail engine is off, or no guardrails are enabled. Enable
              it in Configuration to simulate a prompt.
            </PlaceholderPanel>
          )
        ) : (
          <PlaceholderPanel>
            Enter a prompt and run the simulation to see per-guardrail verdicts
            and the overall decision here.
          </PlaceholderPanel>
        )}
      </div>
    </div>
  );
}

function SimulationResultView({ result }: { result: SimulationResult }) {
  const blocked = result.decision === "block";

  return (
    <div className="flex flex-col gap-4 animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border px-4 py-4 transition-all duration-300",
          blocked
            ? "border-destructive/40 bg-linear-to-br from-destructive/8 via-background to-background"
            : "border-emerald-200/60 bg-linear-to-br from-emerald-50/80 via-background to-background dark:border-emerald-800/40 dark:from-emerald-950/25",
        )}
      >
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent to-transparent",
            blocked ? "via-destructive/40" : "via-emerald-400/50",
          )}
        />
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-300",
              blocked
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : "border-emerald-200/60 bg-emerald-100 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400",
            )}
          >
            {blocked ? (
              <ShieldBan className="size-4" />
            ) : (
              <ShieldCheck className="size-4" />
            )}
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Overall decision
            </p>
            <p
              className={cn(
                "text-lg font-bold tracking-tight",
                blocked
                  ? "text-destructive"
                  : "text-emerald-700 dark:text-emerald-400",
              )}
            >
              {blocked ? "Block" : "Allow"}
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm divide-y divide-border/50">
        {result.results.map((r, index) => {
          const Icon = GUARDRAIL_ICON[r.guardrailType] ?? ShieldAlert;
          const pill = statusPill(r.status);
          return (
            <div
              key={r.guardrailType}
              className="group flex items-center gap-3 px-4 py-3.5 transition-colors duration-200 hover:bg-muted/20"
              style={{ animationDelay: `${index * 40}ms` }}
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground transition-all duration-200 group-hover:border-brand-border/40 group-hover:bg-brand-subtle/30 group-hover:text-brand-strong">
                <Icon className="size-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {guardrailLabel(r.guardrailType)}
                </p>
                <p
                  className="truncate text-xs text-muted-foreground"
                  title={r.reason}
                >
                  {r.reason}
                </p>
              </div>
              <GovernanceStatusPill label={pill.label} tone={pill.tone} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-[72px] rounded-xl" />
      <div className="overflow-hidden rounded-xl border border-border/60">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 border-b border-border/60 px-4 py-3.5 last:border-b-0"
          >
            <Skeleton className="size-8 rounded-lg" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-2.5 w-48" />
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
