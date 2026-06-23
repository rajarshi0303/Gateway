"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  Clock,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatCostUsd } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────

export type AnalyticsResponse = {
  summary: {
    total_requests: number;
    total_cost: number;
    avg_latency: number;
    total_tokens: number;
    error_count: number;
    total_input_tokens: number;
    cached_tokens: number;
    p50_latency: number;
    p95_latency: number;
    p99_latency: number;
    failed_cost: number;
    failed_input_tokens: number;
  };
  summary_prev: {
    total_requests: number;
    total_cost: number;
    avg_latency: number;
    total_tokens: number;
    error_count: number;
  };
  status_codes: {
    rate_limited: number;
    client_4xx: number;
    server_5xx: number;
    no_response: number;
  };
  timeseries: Array<{
    bucket: string;
    requests: number;
    cost: number;
    avg_latency: number | null;
    tokens: number;
    errors: number;
    rate_limited: number;
  }>;
  providers: Array<{ provider: string; requests: number; cost: number }>;
  models: Array<{
    model: string;
    requests: number;
    errors: number;
    tokens: number;
    cost: number;
  }>;
  model_errors?: Array<{ model: string; requests: number; errors: number }>;
  errors: Array<{ error_type: string; requests: number }>;
  by_env: Array<DimensionRow>;
  by_feature: Array<DimensionRow>;
  expensive: Array<{
    id: string;
    started_at: string;
    provider: string;
    model: string;
    status: "ok" | "error";
    cost_usd: number | null;
    total_tokens: number;
    latency_ms: number;
  }>;
  rate_limited: {
    total: number;
    by_provider: Array<{ provider: string; count: number }>;
  };
  headroom: Array<HeadroomRow>;
  facets: {
    providers: string[];
    models: string[];
    envs: string[];
    features: string[];
  };
};

export type HeadroomRow = {
  provider: string;
  model: string;
  captured_at: string;
  requests_limit: number | null;
  requests_remaining: number | null;
  tokens_limit: number | null;
  tokens_remaining: number | null;
  reset_at: string | null;
};

export type DimensionRow = {
  key: string;
  requests: number;
  cost: number;
  tokens: number;
};

export type Bucket = "hour" | "day";

// ── Formatters ────────────────────────────────────────────────────────────────

const numberFormatter = new Intl.NumberFormat();
const hourFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
});
const dayFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

function formatBucket(iso: string, bucket: Bucket): string {
  const date = new Date(iso);
  return bucket === "hour"
    ? hourFormatter.format(date)
    : dayFormatter.format(date);
}

function hasActivity(data: AnalyticsResponse["timeseries"]): boolean {
  return data.some((d) => d.requests > 0);
}

function humanize(value: string): string {
  const spaced = value.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

// ── Shared chart primitives ────────────────────────────────────────────────────

const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  color: "var(--popover-foreground)",
  fontSize: 12,
  boxShadow: "0 8px 30px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)",
  padding: "10px 14px",
} as const;

const axisProps = {
  stroke: "var(--muted-foreground)",
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

const COST_CHART_COLOR = "#10b981";
const BREAKDOWN_COST_COLOR = "#6366f1";
const BREAKDOWN_REQUESTS_COLOR = "#0ea5e9";
const REQUEST_OK_COLOR = "var(--chart-line)";
const REQUEST_ERROR_COLOR = "var(--chart-error)";
const REQUEST_RATE_LIMIT_COLOR = "var(--chart-warning)";
const LATENCY_CHART_COLOR = "#8b5cf6";
const FAILURE_BAR_FILL = "#ef4444";

const cleanAxisTick = {
  fill: "var(--muted-foreground)",
  fontSize: 11,
};

const cleanGrid = {
  stroke: "var(--border)",
  strokeOpacity: 0.45,
  strokeDasharray: "4 4",
} as const;

function CostChartTooltip({
  active,
  payload,
  label,
  bucket,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
  bucket: Bucket;
}) {
  if (!active || !payload?.length) return null;

  const value = Number(payload[0]?.value ?? 0);

  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 shadow-md">
      <p className="text-[11px] font-medium text-muted-foreground">
        {formatBucket(String(label ?? ""), bucket)}
      </p>
      <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
        {formatCostUsd(value)}
      </p>
    </div>
  );
}

function LatencyChartTooltip({
  active,
  payload,
  label,
  bucket,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
  bucket: Bucket;
}) {
  if (!active || !payload?.length) return null;

  const value = Number(payload[0]?.value ?? 0);

  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 shadow-md">
      <p className="text-[11px] font-medium text-muted-foreground">
        {formatBucket(String(label ?? ""), bucket)}
      </p>
      <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
        {numberFormatter.format(Math.round(value))} ms
      </p>
    </div>
  );
}

function RequestsChartTooltip({
  active,
  payload,
  label,
  bucket,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
  bucket: Bucket;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 shadow-md">
      <p className="text-[11px] font-medium text-muted-foreground">
        {formatBucket(String(label ?? ""), bucket)}
      </p>
      <div className="mt-1.5 flex flex-col gap-1">
        {payload.map((entry) => (
          <div
            key={String(entry.name)}
            className="flex items-center justify-between gap-4 text-xs"
          >
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="size-2 rounded-sm"
                style={{ background: entry.color }}
              />
              {REQUEST_SERIES_LABELS[String(entry.name)] ?? String(entry.name)}
            </span>
            <span className="font-semibold tabular-nums text-foreground">
              {numberFormatter.format(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FailuresChartTooltip({
  active,
  payload,
  label,
  isRate,
}: {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: { errors?: number; requests?: number };
  }>;
  label?: string;
  isRate: boolean;
}) {
  if (!active || !payload?.length) return null;

  const value = Number(payload[0]?.value ?? 0);
  const row = payload[0]?.payload;

  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 shadow-md">
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
        {isRate
          ? `${value.toFixed(1)}% (${numberFormatter.format(row?.errors ?? 0)} / ${numberFormatter.format(row?.requests ?? 0)})`
          : numberFormatter.format(value)}
      </p>
    </div>
  );
}

function BreakdownChartTooltip({
  active,
  payload,
  label,
  measure,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
  measure: "cost" | "requests";
}) {
  if (!active || !payload?.length) return null;

  const value = Number(payload[0]?.value ?? 0);
  const isCost = measure === "cost";

  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 shadow-md">
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
        {isCost ? formatCostUsd(value) : numberFormatter.format(value)}
      </p>
    </div>
  );
}

function AreaGradient({
  id,
  color,
  opacity = 0.40,
}: {
  id: string;
  color: string;
  opacity?: number;
}) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={color} stopOpacity={opacity} />
        <stop offset="55%" stopColor={color} stopOpacity={opacity * 0.25} />
        <stop offset="100%" stopColor={color} stopOpacity={0} />
      </linearGradient>
    </defs>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyChart({ height = 260 }: { height?: number }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3"
      style={{ height }}
    >
      <div className="flex size-10 items-center justify-center rounded-xl border border-dashed border-border bg-muted/40">
        <TrendingUp className="size-4 text-muted-foreground/40" />
      </div>
      <span className="text-xs text-muted-foreground/60">
        No data in this range
      </span>
    </div>
  );
}

// ── Chart card wrapper ─────────────────────────────────────────────────────────

function ChartCard({
  title,
  description,
  height = 260,
  headerRight,
  isEmpty = false,
  variant = "warm",
  icon: Icon,
  iconClassName,
  summary,
  children,
}: {
  title: string;
  description: string;
  height?: number;
  headerRight?: React.ReactNode;
  isEmpty?: boolean;
  variant?: "warm" | "clean";
  icon?: LucideIcon;
  iconClassName?: string;
  summary?: string;
  children: React.ReactNode;
}) {
  const isClean = variant === "clean";

  return (
    <Card
      className={cn(
        "relative overflow-hidden",
        isClean
          ? "gap-0 border-border/60 bg-card py-0 shadow-sm"
          : "border-brand-border/55 bg-brand-subtle/25 transition-all duration-200 hover:shadow-md hover:shadow-brand-glow/25 dark:border-border dark:bg-card dark:hover:shadow-black/25",
      )}
    >
      {!isClean ? (
        <>
          <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-brand-subtle/30 via-transparent to-transparent dark:from-primary/4" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-brand-strong/45 to-transparent dark:via-primary/60" />
        </>
      ) : null}
      <CardHeader className={cn(isClean ? "gap-2 px-4 pt-4 pb-2" : "gap-1 pb-2")}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2">
            {isClean && Icon ? (
              <div
                className={cn(
                  "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted/50 text-muted-foreground",
                  iconClassName,
                )}
              >
                <Icon className="size-3.5" />
              </div>
            ) : null}
            <div className="flex min-w-0 flex-col gap-0.5">
              <CardTitle
                className={cn(
                  "text-sm font-semibold tracking-tight",
                  isClean
                    ? "text-foreground"
                    : "text-[#2C2C2C] dark:text-card-foreground",
                )}
              >
                {title}
              </CardTitle>
              <CardDescription
                className={cn(
                  "text-xs",
                  isClean
                    ? "text-muted-foreground"
                    : "text-[#999999] dark:text-muted-foreground",
                )}
              >
                {description}
              </CardDescription>
            </div>
          </div>
          {summary || headerRight ? (
            <div className="flex shrink-0 flex-col items-end gap-2">
              {summary ? (
                <div className="flex flex-col items-end gap-0.5">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Period total
                  </span>
                  <span className="text-lg font-bold tabular-nums leading-none tracking-tight text-foreground">
                    {summary}
                  </span>
                </div>
              ) : null}
              {headerRight}
            </div>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className={cn(isClean ? "px-4 pb-4 pt-0" : "pb-5 pt-1")}>
        {isEmpty ? (
          <EmptyChart height={height} />
        ) : (
          <ResponsiveContainer width="100%" height={height}>
            {children as React.ReactElement}
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

// ── Charts ────────────────────────────────────────────────────────────────────

export function CostOverTimeChart({
  data,
  bucket,
}: {
  data: AnalyticsResponse["timeseries"];
  bucket: Bucket;
}) {
  const empty = !hasActivity(data);
  const totalCost = data.reduce((sum, point) => sum + point.cost, 0);

  return (
    <ChartCard
      variant="clean"
      icon={DollarSign}
      iconClassName="bg-brand-subtle text-brand-strong border border-brand-border/50"
      title="Cost over time"
      description="Daily spend trend for the selected range"
      summary={formatCostUsd(totalCost)}
      isEmpty={empty}
      height={240}
    >
      <AreaChart
        data={data}
        margin={{ top: 4, right: 4, left: -8, bottom: 0 }}
      >
        <AreaGradient id="costFill" color={COST_CHART_COLOR} opacity={0.28} />
        <CartesianGrid
          vertical={false}
          stroke="var(--border)"
          strokeOpacity={0.45}
          strokeDasharray="4 4"
        />
        <XAxis
          dataKey="bucket"
          tickFormatter={(v) => formatBucket(v, bucket)}
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          dy={8}
        />
        <YAxis
          tickFormatter={(v) => formatCostUsd(Number(v))}
          width={64}
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          content={(props) => (
            <CostChartTooltip
              active={props.active}
              payload={
                props.payload as unknown as
                  | Array<{ value?: number }>
                  | undefined
              }
              label={props.label as string | undefined}
              bucket={bucket}
            />
          )}
          cursor={{
            stroke: COST_CHART_COLOR,
            strokeWidth: 1,
            strokeOpacity: 0.35,
            strokeDasharray: "4 4",
          }}
        />
        <Area
          type="monotone"
          dataKey="cost"
          stroke={COST_CHART_COLOR}
          strokeWidth={2}
          fill="url(#costFill)"
          dot={false}
          activeDot={{
            r: 4,
            strokeWidth: 2,
            stroke: "var(--card)",
            fill: COST_CHART_COLOR,
          }}
        />
      </AreaChart>
    </ChartCard>
  );
}

const REQUEST_SERIES_LABELS: Record<string, string> = {
  successful: "Successful",
  other_errors: "Errors",
  rate_limited: "Rate limited",
};

export function RequestsOverTimeChart({
  data,
  bucket,
}: {
  data: AnalyticsResponse["timeseries"];
  bucket: Bucket;
}) {
  const rows = data.map((d) => {
    const otherErrors = Math.max(0, d.errors - d.rate_limited);
    const successful = Math.max(0, d.requests - otherErrors - d.rate_limited);
    return { ...d, successful, other_errors: otherErrors };
  });

  const empty = !hasActivity(data);
  const totalRequests = data.reduce((sum, point) => sum + point.requests, 0);

  const legend = !empty ? (
    <div className="flex flex-wrap items-center justify-end gap-2.5 text-[10px] text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span
          className="inline-block size-2 rounded-sm"
          style={{ background: REQUEST_OK_COLOR }}
        />
        OK
      </span>
      <span className="flex items-center gap-1.5">
        <span
          className="inline-block size-2 rounded-sm"
          style={{ background: REQUEST_ERROR_COLOR }}
        />
        Errors
      </span>
      <span className="flex items-center gap-1.5">
        <span
          className="inline-block size-2 rounded-sm"
          style={{ background: REQUEST_RATE_LIMIT_COLOR }}
        />
        Rate limited
      </span>
    </div>
  ) : undefined;

  return (
    <ChartCard
      variant="clean"
      icon={Activity}
      iconClassName="bg-brand-subtle text-brand-strong ring-1 ring-brand-border/40"
      title="Requests over time"
      description="Request volume with failures and rate limits highlighted"
      summary={numberFormatter.format(totalRequests)}
      headerRight={legend}
      isEmpty={empty}
      height={240}
    >
      <BarChart
        data={rows}
        margin={{ top: 4, right: 4, left: -8, bottom: 0 }}
      >
        <CartesianGrid vertical={false} {...cleanGrid} />
        <XAxis
          dataKey="bucket"
          tickFormatter={(v) => formatBucket(v, bucket)}
          tick={cleanAxisTick}
          tickLine={false}
          axisLine={false}
          dy={8}
        />
        <YAxis
          tickFormatter={(v) => numberFormatter.format(Number(v))}
          width={48}
          tick={cleanAxisTick}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          content={(props) => (
            <RequestsChartTooltip
              active={props.active}
              payload={
                props.payload as unknown as
                  | Array<{ name?: string; value?: number; color?: string }>
                  | undefined
              }
              label={props.label as string | undefined}
              bucket={bucket}
            />
          )}
          cursor={{ fill: "var(--muted)", opacity: 0.25 }}
        />
        <Bar
          dataKey="successful"
          stackId="a"
          fill={REQUEST_OK_COLOR}
          stroke="var(--card)"
          strokeWidth={1}
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey="other_errors"
          stackId="a"
          fill={REQUEST_ERROR_COLOR}
          stroke="var(--card)"
          strokeWidth={1}
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey="rate_limited"
          stackId="a"
          fill={REQUEST_RATE_LIMIT_COLOR}
          stroke="var(--card)"
          strokeWidth={1}
          radius={[3, 3, 0, 0]}
        />
      </BarChart>
    </ChartCard>
  );
}

export function LatencyTrendChart({
  data,
  bucket,
}: {
  data: AnalyticsResponse["timeseries"];
  bucket: Bucket;
}) {
  const empty = !hasActivity(data);
  const latencyPoints = data.filter((point) => point.avg_latency != null);
  const avgLatency =
    latencyPoints.length > 0
      ? latencyPoints.reduce((sum, point) => sum + (point.avg_latency ?? 0), 0) /
        latencyPoints.length
      : 0;

  return (
    <ChartCard
      variant="clean"
      icon={Clock}
      iconClassName="bg-violet-500/10 text-violet-600 dark:text-violet-400"
      title="Latency trend"
      description="Average upstream latency for the selected range"
      summary={`${numberFormatter.format(Math.round(avgLatency))} ms`}
      isEmpty={empty}
      height={240}
    >
      <AreaChart
        data={data}
        margin={{ top: 4, right: 4, left: -8, bottom: 0 }}
      >
        <AreaGradient id="latencyFill" color={LATENCY_CHART_COLOR} opacity={0.28} />
        <CartesianGrid vertical={false} {...cleanGrid} />
        <XAxis
          dataKey="bucket"
          tickFormatter={(v) => formatBucket(v, bucket)}
          tick={cleanAxisTick}
          tickLine={false}
          axisLine={false}
          dy={8}
        />
        <YAxis
          tickFormatter={(v) =>
            numberFormatter.format(Math.round(Number(v)))
          }
          width={56}
          tick={cleanAxisTick}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          content={(props) => (
            <LatencyChartTooltip
              active={props.active}
              payload={
                props.payload as unknown as
                  | Array<{ value?: number }>
                  | undefined
              }
              label={props.label as string | undefined}
              bucket={bucket}
            />
          )}
          cursor={{
            stroke: LATENCY_CHART_COLOR,
            strokeWidth: 1,
            strokeOpacity: 0.35,
            strokeDasharray: "4 4",
          }}
        />
        <Area
          type="monotone"
          dataKey="avg_latency"
          stroke={LATENCY_CHART_COLOR}
          strokeWidth={2}
          fill="url(#latencyFill)"
          dot={false}
          activeDot={{
            r: 4,
            strokeWidth: 2,
            stroke: "var(--card)",
            fill: LATENCY_CHART_COLOR,
          }}
          connectNulls
        />
      </AreaChart>
    </ChartCard>
  );
}

const STATUS_CODE_COLORS: Record<string, string> = {
  "Rate limited (429)": REQUEST_RATE_LIMIT_COLOR,
  "Client (4xx)": REQUEST_ERROR_COLOR,
  "Server (5xx)": "#6366f1",
  "No response": "#64748b",
};

type FailureMode = "type" | "status" | "model";

const FAILURE_DESCRIPTIONS: Record<FailureMode, string> = {
  type: "Failed requests grouped by failure class",
  status: "Throttling, client errors, and provider failures",
  model: "Share of each model's requests that failed",
};

type FailureRow = {
  key: string;
  value: number;
  fill?: string;
  errors?: number;
  requests?: number;
};

export function FailuresChart({ data }: { data: AnalyticsResponse }) {
  const [mode, setMode] = useState<FailureMode>("type");
  const isRate = mode === "model";

  const rows: FailureRow[] = (() => {
    switch (mode) {
      case "type":
        return data.errors
          .map((d) => ({ key: humanize(d.error_type), value: d.requests }))
          .sort((a, b) => b.value - a.value);
      case "status":
        return [
          {
            key: "Rate limited (429)",
            value: data.status_codes.rate_limited,
          },
          { key: "Client (4xx)", value: data.status_codes.client_4xx },
          { key: "Server (5xx)", value: data.status_codes.server_5xx },
          { key: "No response", value: data.status_codes.no_response },
        ]
          .filter((r) => r.value > 0)
          .map((r) => ({ ...r, fill: STATUS_CODE_COLORS[r.key] }));
      case "model":
        return (data.model_errors ?? data.models)
          .filter((m) => m.requests > 0 && m.errors > 0)
          .map((m) => ({
            key: m.model,
            value: (m.errors / m.requests) * 100,
            errors: m.errors,
            requests: m.requests,
          }))
          .sort((a, b) => b.value - a.value);
    }
  })();

  const modeSelect = (
    <Select value={mode} onValueChange={(v) => setMode(v as FailureMode)}>
      <SelectTrigger
        size="sm"
        className="h-7 w-36 border-border/60 bg-background text-xs"
        aria-label="Break down by"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="type">By type</SelectItem>
        <SelectItem value="status">By status code</SelectItem>
        <SelectItem value="model">By model</SelectItem>
      </SelectContent>
    </Select>
  );

  return (
    <ChartCard
      variant="clean"
      icon={AlertTriangle}
      iconClassName={
        data.summary.error_count > 0
          ? "bg-red-500/10 text-red-600 dark:text-red-400"
          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      }
      title="Failures"
      description={FAILURE_DESCRIPTIONS[mode]}
      summary={numberFormatter.format(data.summary.error_count)}
      headerRight={modeSelect}
      isEmpty={rows.length === 0}
      height={240}
    >
      <BarChart
        data={rows}
        layout="vertical"
        margin={{ top: 4, right: 8, left: 4, bottom: 0 }}
      >
        <CartesianGrid horizontal={false} {...cleanGrid} />
        <XAxis
          type="number"
          unit={isRate ? "%" : undefined}
          allowDecimals={isRate}
          tickFormatter={(v) =>
            isRate
              ? Number(v).toFixed(0)
              : numberFormatter.format(Number(v))
          }
          tick={cleanAxisTick}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          type="category"
          dataKey="key"
          width={132}
          tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          content={(props) => (
            <FailuresChartTooltip
              active={props.active}
              payload={
                props.payload as unknown as
                  | Array<{ value?: number; payload?: FailureRow }>
                  | undefined
              }
              label={props.label as string | undefined}
              isRate={isRate}
            />
          )}
          cursor={{ fill: "var(--muted)", opacity: 0.25 }}
        />
        <Bar
          dataKey="value"
          fill={FAILURE_BAR_FILL}
          radius={[0, 4, 4, 0]}
          barSize={18}
        >
          {rows.map((row) => (
            <Cell key={row.key} fill={row.fill ?? FAILURE_BAR_FILL} />
          ))}
        </Bar>
      </BarChart>
    </ChartCard>
  );
}

type CostDimension = "feature" | "env" | "model" | "provider";
type Measure = "cost" | "requests";

const DIMENSION_LABELS: Record<CostDimension, string> = {
  feature: "feature",
  env: "environment",
  model: "model",
  provider: "provider",
};

const MEASURE_LABELS: Record<Measure, string> = {
  cost: "Cost",
  requests: "Requests",
};

export function DimensionBreakdownChart({
  data,
}: {
  data: AnalyticsResponse;
}) {
  const [dimension, setDimension] = useState<CostDimension>("feature");
  const [measure, setMeasure] = useState<Measure>("cost");

  const source = (() => {
    switch (dimension) {
      case "feature":
        return data.by_feature.map((d) => ({
          key: d.key,
          cost: d.cost,
          requests: d.requests,
        }));
      case "env":
        return data.by_env.map((d) => ({
          key: d.key,
          cost: d.cost,
          requests: d.requests,
        }));
      case "model":
        return data.models.map((d) => ({
          key: d.model,
          cost: d.cost,
          requests: d.requests,
        }));
      case "provider":
        return data.providers.map((d) => ({
          key: d.provider,
          cost: d.cost,
          requests: d.requests,
        }));
    }
  })();

  const isCost = measure === "cost";
  const rows = source
    .map((d) => ({ key: d.key, value: isCost ? d.cost : d.requests }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  const totalValue = source.reduce(
    (sum, row) => sum + (isCost ? row.cost : row.requests),
    0,
  );
  const summary = isCost
    ? formatCostUsd(totalValue)
    : numberFormatter.format(totalValue);
  const barColor = isCost ? BREAKDOWN_COST_COLOR : BREAKDOWN_REQUESTS_COLOR;

  const filterControls = (
    <div className="flex shrink-0 items-center gap-1.5">
      <Select
        value={measure}
        onValueChange={(v) => setMeasure(v as Measure)}
      >
        <SelectTrigger
          size="sm"
          className="h-7 w-24 border-border/60 bg-background text-xs"
          aria-label="Measure"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="cost">Cost</SelectItem>
          <SelectItem value="requests">Requests</SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={dimension}
        onValueChange={(v) => setDimension(v as CostDimension)}
      >
        <SelectTrigger
          size="sm"
          className="h-7 w-32 border-border/60 bg-background text-xs"
          aria-label="Group by"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="feature">Feature</SelectItem>
          <SelectItem value="env">Environment</SelectItem>
          <SelectItem value="model">Model</SelectItem>
          <SelectItem value="provider">Provider</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <ChartCard
      variant="clean"
      icon={isCost ? DollarSign : Activity}
      iconClassName={
        isCost
          ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
          : "bg-sky-500/10 text-sky-600 dark:text-sky-400"
      }
      title={`${MEASURE_LABELS[measure]} by ${DIMENSION_LABELS[dimension]}`}
      description={
        isCost
          ? "Spend breakdown for the selected range"
          : "Request volume breakdown for the selected range"
      }
      summary={summary}
      headerRight={filterControls}
      isEmpty={rows.length === 0}
      height={240}
    >
      <BarChart
        data={rows}
        layout="vertical"
        margin={{ top: 4, right: 8, left: 4, bottom: 0 }}
      >
        <CartesianGrid
          horizontal={false}
          stroke="var(--border)"
          strokeOpacity={0.45}
          strokeDasharray="4 4"
        />
        <XAxis
          type="number"
          allowDecimals={isCost}
          tickFormatter={(v) =>
            isCost
              ? formatCostUsd(Number(v))
              : numberFormatter.format(Number(v))
          }
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          type="category"
          dataKey="key"
          width={108}
          tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          content={(props) => (
            <BreakdownChartTooltip
              active={props.active}
              payload={
                props.payload as unknown as
                  | Array<{ value?: number }>
                  | undefined
              }
              label={props.label as string | undefined}
              measure={measure}
            />
          )}
          cursor={{ fill: "var(--muted)", opacity: 0.25 }}
        />
        <Bar
          dataKey="value"
          fill={barColor}
          radius={[0, 4, 4, 0]}
          barSize={18}
        />
      </BarChart>
    </ChartCard>
  );
}
