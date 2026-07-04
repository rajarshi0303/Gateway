"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Zap,
  DollarSign,
  Copy,
  Check,
  Activity,
  Gauge,
  RefreshCw,
  Tag,
  Sparkles,
  Info,
} from "lucide-react";

import { CodeBlock } from "@/components/code-block";
import { ProviderLogo } from "@/components/provider-logo";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { PROVIDER_LABELS } from "@/lib/validations/provider-keys";
import {
  metadataValue,
  RESPONSE_SCORE_COMPONENT_LABELS,
  type RequestLog,
  type RateLimitSnapshot,
  type RateLimitWindow,
  type RetryEvent,
  type ResponseScoreBreakdown,
} from "./columns";

type PayloadResponse = {
  request_body: unknown;
  response_body: unknown;
};

// ── Formatters ──────────────────────────────────────────────────────────────

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const numberFormatter = new Intl.NumberFormat();

function formatCost(value: number | null): string {
  if (value == null) return "—";
  if (value === 0) return "$0.00";
  if (value < 0.0001) return `$${value.toFixed(8)}`;
  if (value < 0.01) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(4)}`;
}

function formatErrorType(value: string): string {
  return value
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function formatWindow(window: RateLimitWindow): string {
  const remaining =
    window.remaining != null ? numberFormatter.format(window.remaining) : "—";
  const limit =
    window.limit != null ? numberFormatter.format(window.limit) : "—";
  const base = `${remaining} / ${limit}`;
  if (!window.resetAt) return base;
  return `${base} · resets ${timeFormatter.format(new Date(window.resetAt))}`;
}

// ── Fetch ────────────────────────────────────────────────────────────────────

async function fetchPayload(id: string): Promise<PayloadResponse> {
  const res = await fetch(`/api/request-logs/${id}/payload`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? "Failed to load request payload.");
  }
  return (await res.json()) as PayloadResponse;
}

// ── Primitives ───────────────────────────────────────────────────────────────

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button
      onClick={copy}
      className="ml-1 inline-flex items-center rounded p-0.5 text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
      aria-label="Copy"
    >
      {copied ? (
        <Check className="size-3 text-emerald-500" />
      ) : (
        <Copy className="size-3" />
      )}
    </button>
  );
}

// Stat card — the colored top-border accent encodes semantic meaning at a glance,
// complementing the icon and tone without repeating the label.
function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: "default" | "success" | "warning" | "danger";
}) {
  const iconTone =
    tone === "success"
      ? "text-emerald-500"
      : tone === "warning"
        ? "text-amber-500"
        : tone === "danger"
          ? "text-red-500"
          : "text-muted-foreground";

  // Top accent bar color matches the semantic tone so the grid reads at a glance.
  const accentBorder =
    tone === "success"
      ? "border-t-emerald-500"
      : tone === "warning"
        ? "border-t-amber-500"
        : tone === "danger"
          ? "border-t-destructive"
          : "border-t-brand/70";

  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-lg border border-border/60 bg-muted/30 px-3.5 py-3",
        "border-t-2",
        accentBorder,
      )}
    >
      <div className="flex items-center gap-1.5">
        <Icon className={cn("size-3.5 shrink-0", iconTone)} />
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
      </div>
      <div className="font-mono text-sm font-semibold tabular-nums text-foreground">
        {value}
      </div>
      {sub && (
        <div className="text-[11px] text-muted-foreground/70">{sub}</div>
      )}
    </div>
  );
}

// A simple label → value row used inside grouped sections.
function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6 py-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-right font-mono text-xs tabular-nums text-foreground">
        {value}
      </span>
    </div>
  );
}

// Token bar: proportional bar broken into in / out / cached segments.
function TokenBreakdown({
  input,
  output,
  cached,
  reasoning,
}: {
  input: number;
  output: number;
  cached: number;
  reasoning: number;
}) {
  const total = input + output;
  const pct = (n: number) =>
    total === 0 ? 0 : Math.round((n / total) * 100);

  const rows = [
    { label: "Input", value: input, color: "bg-primary/70", pct: pct(input) },
    { label: "Output", value: output, color: "bg-primary/30", pct: pct(output) },
    ...(cached > 0
      ? [{ label: "Cached input", value: cached, color: "bg-emerald-500/60", pct: pct(cached) }]
      : []),
    ...(reasoning > 0
      ? [{ label: "Reasoning", value: reasoning, color: "bg-violet-500/60", pct: pct(reasoning) }]
      : []),
  ];

  return (
    <div className="flex flex-col gap-2.5">
      {/* Stacked bar */}
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
        {rows.map((r) => (
          <div
            key={r.label}
            className={cn("h-full transition-all", r.color)}
            style={{ width: `${r.pct}%` }}
          />
        ))}
      </div>
      {/* Legend */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className={cn("size-2 shrink-0 rounded-sm", r.color)} />
              <span className="text-[11px] text-muted-foreground">{r.label}</span>
            </div>
            <span className="font-mono text-[11px] font-medium tabular-nums text-foreground">
              {r.value === 0 ? "—" : numberFormatter.format(r.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Timeline-style retry events — each attempt is a node in a vertical list,
// making the back-pressure sequence easy to read at a glance.
function RetryEventsSection({
  retryCount,
  retryEvents,
}: {
  retryCount: number;
  retryEvents: RetryEvent[] | null;
}) {
  if (retryCount === 0) return null;

  return (
    <Section title={`Retries (${retryCount})`} icon={RefreshCw}>
      {retryEvents && retryEvents.length > 0 ? (
        <div className="flex flex-col">
          {retryEvents.map((evt, i) => {
            const isLast = i === retryEvents.length - 1;
            const isFailed =
              evt.status == null || evt.status === 429 || evt.status >= 400;
            return (
              <div key={evt.attempt} className="flex items-start gap-3">
                {/* Timeline spine */}
                <div className="flex w-4 shrink-0 flex-col items-center">
                  <div
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full ring-2 ring-background",
                      isFailed ? "bg-amber-500" : "bg-emerald-500",
                    )}
                  />
                  {!isLast && (
                    <div className="mt-1 w-px flex-1 bg-border/60" style={{ minHeight: "20px" }} />
                  )}
                </div>

                {/* Attempt details */}
                <div className={cn("flex-1 pb-3", isLast && "pb-0")}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground">
                      Attempt #{evt.attempt}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      {numberFormatter.format(evt.delayMs)} ms delay
                    </span>
                  </div>
                  {evt.status != null ? (
                    <span
                      className={cn(
                        "mt-1 inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums",
                        evt.status === 429
                          ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                          : "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400",
                      )}
                    >
                      HTTP {evt.status}
                    </span>
                  ) : (
                    <span className="mt-1 inline-block text-[11px] text-muted-foreground/60">
                      Network error
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground/60">
          {retryCount} {retryCount === 1 ? "retry" : "retries"}, no detail recorded
        </p>
      )}
    </Section>
  );
}

// Rate-limit rows section.
function RateLimitSection({ snapshot }: { snapshot: RateLimitSnapshot }) {
  const windows = (
    [
      ["Requests", snapshot.requests],
      ["Tokens", snapshot.tokens],
      ["Input tokens", snapshot.inputTokens],
      ["Output tokens", snapshot.outputTokens],
    ] as Array<[string, RateLimitWindow | undefined]>
  ).filter((entry): entry is [string, RateLimitWindow] => entry[1] != null);

  if (windows.length === 0 && snapshot.retryAfterSeconds == null) return null;

  return (
    <Section title="Rate Limits" icon={Gauge}>
      <div className="divide-y divide-border/50">
        {windows.map(([label, window]) => (
          <Row key={label} label={label} value={formatWindow(window)} />
        ))}
        {snapshot.retryAfterSeconds != null && (
          <Row
            label="Retry after"
            value={`${numberFormatter.format(snapshot.retryAfterSeconds)}s`}
          />
        )}
      </div>
    </Section>
  );
}

// Caller metadata — the three supported keys persisted on the log row
// (env, feature, customer_user_id). Renders nothing when none are present.
const METADATA_FIELDS: Array<{ key: string; label: string; mono?: boolean }> = [
  { key: "env", label: "Environment" },
  { key: "feature", label: "Feature" },
  { key: "customer_user_id", label: "Customer User ID", mono: true },
];

function MetadataSection({
  metadata,
}: {
  metadata: Record<string, string> | null;
}) {
  const rows = METADATA_FIELDS.map((field) => ({
    ...field,
    value: metadataValue(metadata, field.key),
  })).filter((row) => row.value != null);

  if (rows.length === 0) return null;

  return (
    <Section title="Metadata" icon={Tag}>
      <div className="divide-y divide-border/50 rounded-lg border border-border/60 px-3.5">
        {rows.map((row) => (
          <Row
            key={row.key}
            label={row.label}
            value={
              row.mono ? (
                <span className="inline-flex items-center">
                  {row.value}
                  <CopyButton value={row.value!} />
                </span>
              ) : (
                <span className="capitalize">{row.value}</span>
              )
            }
          />
        ))}
      </div>
    </Section>
  );
}

// Titled section wrapper.
function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="size-3.5 text-muted-foreground/60" />}
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </h3>
      </div>
      {children}
    </div>
  );
}

// Response Score palette — mirrors the table badge tones.
function scoreNumberTone(score: number): string {
  if (score >= 80) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 60) return "text-foreground";
  if (score >= 40) return "text-amber-600 dark:text-amber-500";
  return "text-red-600 dark:text-red-400";
}

function scoreBadgeTone(score: number): string {
  if (score >= 80)
    return "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  if (score >= 60) return "border-border/60 bg-muted/60 text-muted-foreground";
  if (score >= 40)
    return "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400";
  return "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400";
}

function scoreLabel(score: number): string {
  if (score >= 90) return "Excellent";
  if (score >= 80) return "Great";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  return "Poor";
}

const SCORE_COMPONENT_BARS: Record<string, string> = {
  reliability: "bg-emerald-500",
  latency: "bg-primary",
  trustworthiness: "bg-violet-500",
};

function ScoreComponentRow({
  componentKey,
  label,
  value,
  weight,
}: {
  componentKey: string;
  label: string;
  value: number;
  weight: number;
}) {
  const bar =
    SCORE_COMPONENT_BARS[componentKey] ?? "bg-muted-foreground";
  const weightPct = Math.round(weight * 100);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <span className="w-[5.5rem] shrink-0 text-[11px] text-muted-foreground">
          {label}
        </span>
        <div className="min-w-0 flex-1 overflow-hidden rounded-full bg-muted/70">
          <div
            className={cn(
              "h-1 rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
              bar,
            )}
            style={{ width: `${value}%` }}
          />
        </div>
        <span className="w-14 shrink-0 text-right font-mono text-[11px] tabular-nums text-foreground">
          {value}
          <span className="ml-1 text-muted-foreground/60">{weightPct}%</span>
        </span>
      </div>
    </div>
  );
}

// Per-response quality score with its component breakdown (backend migration
// 040). Renders the headline number, each contributing component's sub-score +
// weight, and — when trustworthiness wasn't sampled — a note so a 2-signal score
// isn't mistaken for a full one.
function ResponseScoreSection({
  score,
  breakdown,
}: {
  score: number;
  breakdown: ResponseScoreBreakdown | null;
}) {
  const components = breakdown
    ? (
        ["reliability", "latency", "trustworthiness"] as const
      ).flatMap((key) => {
        const c = breakdown.components[key];
        return c ? [{ key, ...c }] : [];
      })
    : [];
  const hasTrust = breakdown?.components.trustworthiness != null;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-3.5 text-muted-foreground/60" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Response Score
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "font-mono text-sm font-semibold tabular-nums leading-none",
              scoreNumberTone(score),
            )}
          >
            {score}
          </span>
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-medium leading-none",
              scoreBadgeTone(score),
            )}
          >
            {scoreLabel(score)}
          </span>
        </div>
      </div>

      {(components.length > 0 || (breakdown && !hasTrust)) && (
        <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
          {components.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {components.map((c) => (
                <ScoreComponentRow
                  key={c.key}
                  componentKey={c.key}
                  label={RESPONSE_SCORE_COMPONENT_LABELS[c.key] ?? c.key}
                  value={c.value}
                  weight={c.weight}
                />
              ))}
            </div>
          )}

          {breakdown && !hasTrust && (
            <div
              className={cn(
                "flex gap-2",
                components.length > 0 &&
                  "mt-2 border-t border-border/50 pt-2",
              )}
            >
              <Info className="mt-px size-3 shrink-0 text-muted-foreground/70" />
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                Trustworthiness wasn&apos;t sampled — scored on remaining
                signals (re-normalized), not penalized.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Payload display — either a code block or an empty-state message.
function PayloadBody({ body }: { body: unknown }) {
  if (body == null) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed border-border/60 py-8 text-xs text-muted-foreground/60">
        Not captured
      </div>
    );
  }
  return <CodeBlock language="json" code={JSON.stringify(body, null, 2)} />;
}

// ── Main component ───────────────────────────────────────────────────────────

export function RequestLogDetailSheet({
  log,
  open,
  onOpenChange,
}: {
  log: RequestLog | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["request-log-payload", log?.id],
    queryFn: () => fetchPayload(log!.id),
    staleTime: Infinity,
    enabled: open && !!log,
  });

  const isOk = log?.status === "ok";
  const isRateLimited =
    log?.error_type === "rate_limit" || log?.provider_status_code === 429;

  const statusTone = isOk
    ? "success"
    : isRateLimited
      ? "warning"
      : ("danger" as const);

  const latencyTone =
    (log?.latency_ms ?? 0) >= 10_000
      ? ("danger" as const)
      : (log?.latency_ms ?? 0) >= 3_000
        ? ("warning" as const)
        : ("default" as const);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        {log ? (
          <>
            {/* ── Header — model name is the visual hero ── */}
            <div className="relative flex flex-col gap-2 border-b border-border/60 bg-muted/20 px-5 pb-4 pt-5">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_70%_at_0%_0%,oklch(0.97_0.04_85/30%),transparent_55%)] dark:bg-[radial-gradient(ellipse_80%_70%_at_0%_0%,oklch(0.28_0.06_55/25%),transparent_55%)]" />
              <div className="relative">
              {/* Visually hidden accessible title */}
              <SheetTitle className="sr-only">
                Request log — {log.model}
              </SheetTitle>
              <SheetDescription className="sr-only">
                Detail view for request {log.id} made at{" "}
                {dateFormatter.format(new Date(log.started_at))}
              </SheetDescription>

              {/* Eyebrow: status pill + provider badge */}
              <div className="flex items-center justify-between gap-3">
                {/* Status — first thing the eye finds */}
                <div
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                    isOk
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : isRateLimited
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                        : "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400",
                  )}
                >
                  {isOk ? (
                    <CheckCircle2 className="size-3" />
                  ) : isRateLimited ? (
                    <AlertTriangle className="size-3" />
                  ) : (
                    <XCircle className="size-3" />
                  )}
                  {isOk
                    ? "Success"
                    : isRateLimited
                      ? `Rate limited${log.provider_status_code != null ? ` · ${log.provider_status_code}` : ""}`
                      : log.provider_status_code != null
                        ? `Error · ${log.provider_status_code}`
                        : "Error"}
                </div>

                {/* Provider badge — pushed right, secondary information */}
                <div className="flex items-center gap-1.5">
                  <ProviderLogo provider={log.provider} size={18} />
                  <span className="text-xs font-medium text-muted-foreground">
                    {PROVIDER_LABELS[log.provider] ?? log.provider}
                  </span>
                </div>
              </div>

              {/* Model name — the visual anchor of the header */}
              <div className="font-mono text-xl font-bold leading-tight tracking-tight text-foreground">
                {log.model}
              </div>

              {/* Timestamp + request ID */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="size-3" />
                  {dateFormatter.format(new Date(log.started_at))}
                </span>
                {log.provider_request_id && (
                  <span className="flex items-center gap-0.5 font-mono">
                    <span className="text-muted-foreground/50">#</span>
                    <span className="text-foreground/70">
                      {log.provider_request_id.slice(0, 18)}
                      {log.provider_request_id.length > 18 ? "…" : ""}
                    </span>
                    <CopyButton value={log.provider_request_id} />
                  </span>
                )}
              </div>
              </div>
            </div>

            {/* ── Scrollable body ── */}
            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
              {/* Stat cards — accent border color encodes the semantic tone */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <StatCard
                  icon={Activity}
                  label="Tokens"
                  value={numberFormatter.format(log.total_tokens)}
                  sub={`${numberFormatter.format(log.input_tokens)} in · ${numberFormatter.format(log.output_tokens)} out`}
                  tone="default"
                />
                <StatCard
                  icon={DollarSign}
                  label="Cost"
                  value={formatCost(log.cost_usd)}
                  tone="success"
                />
                <StatCard
                  icon={Zap}
                  label="Latency"
                  value={`${numberFormatter.format(log.latency_ms)} ms`}
                  tone={latencyTone}
                />
                <StatCard
                  icon={isOk ? CheckCircle2 : XCircle}
                  label="Status"
                  value={
                    isOk
                      ? "OK"
                      : log.provider_status_code != null
                        ? String(log.provider_status_code)
                        : "Error"
                  }
                  tone={statusTone}
                />
              </div>

              {/* Token breakdown */}
              {log.total_tokens > 0 && (
                <Section title="Token Breakdown" icon={Activity}>
                  <TokenBreakdown
                    input={log.input_tokens}
                    output={log.output_tokens}
                    cached={log.cached_input_tokens}
                    reasoning={log.reasoning_tokens}
                  />
                </Section>
              )}

              {/* Response Score (delivered responses only; null → not scored) */}
              {log.response_score != null && (
                <ResponseScoreSection
                  score={log.response_score}
                  breakdown={log.response_score_breakdown}
                />
              )}

              {/* Routing decision (model: "auto" requests only) */}
              {log.requested_model === "auto" && log.routing_goal && (
                <Section title="Routing Decision" icon={Gauge}>
                  <div className="rounded-lg border border-border/60">
                    <div className="px-3.5">
                      <Row label="Requested model" value={log.requested_model} />
                      <Row
                        label="Resolved"
                        value={`${log.provider} / ${log.model}`}
                      />
                      <Row
                        label="Goal"
                        value={
                          <span className="capitalize">
                            {log.routing_goal.replace(/_/g, " ")}
                          </span>
                        }
                      />
                    </div>
                    {log.routing_reason && (
                      <p className="border-t border-border/60 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                        {log.routing_reason}
                      </p>
                    )}
                  </div>
                </Section>
              )}

              {/* Caller metadata (env / feature / customer_user_id) */}
              <MetadataSection metadata={log.metadata} />

              {/* Error details */}
              {!isOk && (log.error_type || log.error_message) && (
                <Section title="Error Details" icon={XCircle}>
                  <div className="rounded-lg border border-red-200/60 bg-red-50/50 dark:border-red-900/40 dark:bg-red-950/20">
                    {log.error_type && (
                      <div className="flex items-center gap-2 border-b border-red-200/50 px-3.5 py-2.5 dark:border-red-900/30">
                        <span className="rounded-md border border-red-500/20 bg-red-500/10 px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-red-700 dark:text-red-400">
                          {formatErrorType(log.error_type)}
                        </span>
                      </div>
                    )}
                    {log.error_message && (
                      <p className="px-3.5 py-2.5 text-xs leading-relaxed text-red-700 dark:text-red-300">
                        {log.error_message}
                      </p>
                    )}
                  </div>
                </Section>
              )}

              {/* Retry events — timeline layout */}
              {log.retry_count > 0 && (
                <RetryEventsSection
                  retryCount={log.retry_count}
                  retryEvents={log.retry_events}
                />
              )}

              {/* Rate limits */}
              {log.rate_limit && (
                <RateLimitSection snapshot={log.rate_limit} />
              )}

              {/* Payload tabs */}
              <Section title="Payload">
                {isPending ? (
                  <div className="flex flex-col gap-3">
                    <Skeleton className="h-8 w-40 rounded-md" />
                    <Skeleton className="h-40 w-full rounded-lg" />
                  </div>
                ) : isError ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                    {error instanceof Error
                      ? error.message
                      : "Failed to load request payload."}
                  </div>
                ) : data.request_body == null && data.response_body == null ? (
                  <div className="rounded-lg border border-dashed border-border/60 bg-muted/20 px-4 py-5 text-center">
                    <p className="text-sm text-muted-foreground">
                      No payload captured for this request.
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground/60">
                      Enable payload logging in Organization settings to capture
                      request and response bodies for future calls.
                    </p>
                  </div>
                ) : (
                  <Tabs defaultValue="request" className="w-full">
                    <TabsList className="mb-3 h-8 w-full justify-start gap-0 rounded-lg bg-muted/50 p-0.5">
                      <TabsTrigger
                        value="request"
                        className="h-7 flex-none rounded-md px-3 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm"
                      >
                        Request
                      </TabsTrigger>
                      <TabsTrigger
                        value="response"
                        className="h-7 flex-none rounded-md px-3 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm"
                      >
                        Response
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent value="request" className="mt-0">
                      <PayloadBody body={data.request_body} />
                    </TabsContent>
                    <TabsContent value="response" className="mt-0">
                      <PayloadBody body={data.response_body} />
                    </TabsContent>
                  </Tabs>
                )}
              </Section>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
