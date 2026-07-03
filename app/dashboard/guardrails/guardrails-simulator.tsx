"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Fingerprint,
  Hash,
  Play,
  Regex,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  TextSearch,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  GUARDRAIL_TYPE_LABELS,
  simulationResponseSchema,
  type SimulationResult,
} from "@/lib/validations/guardrails";
import { GovernanceStatusPill } from "../cost-governance/governance-table-primitives";

// Icon per guardrail type (mirrors violations-table GUARDRAIL_META). Falls back to
// a generic shield icon for a future guardrail type not listed here.
const GUARDRAIL_ICON: Record<string, LucideIcon> = {
  pii: Fingerprint,
  prompt_injection: ShieldAlert,
  keyword_blocking: TextSearch,
  max_input_tokens: Hash,
  content_moderation: ShieldBan,
  custom_regex: Regex,
};

type Tone = "success" | "warning" | "danger" | "neutral" | "info";

// Map a simulator status to a pill. Unknown/new statuses render neutral so nothing
// is silently dropped from the display.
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
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40">
          <Play className="size-4 text-muted-foreground" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">Prompt simulator</p>
          <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-muted-foreground">
            Paste a prompt to see how your currently-saved guardrails would judge
            it — the verdict of every active guardrail and the overall decision.
            This runs a dry evaluation only: nothing is sent to a provider, logged,
            or recorded as a violation.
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
          rows={5}
          className="resize-y font-mono text-sm"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-muted-foreground">
            Tip: press ⌘/Ctrl + Enter to run.
          </span>
          <Button
            type="button"
            size="sm"
            disabled={!canRun}
            onClick={handleRun}
            className="gap-1.5"
          >
            {mutation.isPending ? (
              <>
                <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Running…
              </>
            ) : (
              <>
                <Play className="size-3.5" />
                Run simulation
              </>
            )}
          </Button>
        </div>
      </div>

      {mutation.isPending ? (
        <ResultSkeleton />
      ) : mutation.isError ? (
        <div className="rounded-lg border border-red-300/60 bg-red-50/60 px-4 py-8 text-center text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300">
          {(mutation.error as Error)?.message ?? "Couldn't run the simulation."}
        </div>
      ) : result ? (
        result.engineEnabled ? (
          <SimulationResultView result={result} />
        ) : (
          <div className="rounded-lg border border-dashed border-border/60 bg-muted/20 px-4 py-8 text-center text-sm text-muted-foreground">
            The guardrail engine is off, or no guardrails are enabled. Enable it in
            the Configuration tab to simulate a prompt.
          </div>
        )
      ) : (
        <div className="rounded-lg border border-dashed border-border/60 bg-muted/20 px-4 py-8 text-center text-sm text-muted-foreground">
          Enter a prompt and run the simulation to see per-guardrail results here.
        </div>
      )}
    </div>
  );
}

function SimulationResultView({ result }: { result: SimulationResult }) {
  const blocked = result.decision === "block";

  return (
    <div className="flex flex-col gap-4">
      {/* Overall decision */}
      <div
        className={
          blocked
            ? "flex items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3"
            : "flex items-center gap-3 rounded-lg border border-emerald-200/60 bg-emerald-50 px-4 py-3 dark:border-emerald-800/40 dark:bg-emerald-950/20"
        }
      >
        <div
          className={
            blocked
              ? "flex size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive"
              : "flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
          }
        >
          {blocked ? (
            <ShieldBan className="size-4" />
          ) : (
            <ShieldCheck className="size-4" />
          )}
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Overall decision
          </p>
          <p
            className={
              blocked
                ? "text-base font-semibold text-destructive"
                : "text-base font-semibold text-emerald-700 dark:text-emerald-400"
            }
          >
            {blocked ? "BLOCK" : "ALLOW"}
          </p>
        </div>
      </div>

      {/* Per-guardrail results */}
      <div className="overflow-hidden rounded-lg border border-border/60 bg-card divide-y divide-border/60">
        {result.results.map((r) => {
          const Icon = GUARDRAIL_ICON[r.guardrailType] ?? ShieldAlert;
          const pill = statusPill(r.status);
          return (
            <div
              key={r.guardrailType}
              className="flex items-center gap-3 px-4 py-3"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border/60 bg-muted/40 text-muted-foreground">
                <Icon className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {guardrailLabel(r.guardrailType)}
                </p>
                <p className="truncate text-xs text-muted-foreground" title={r.reason}>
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
      <Skeleton className="h-16 rounded-lg" />
      <div className="overflow-hidden rounded-lg border border-border/60">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-border/60 px-4 py-3 last:border-b-0">
            <Skeleton className="size-8 rounded-md" />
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
