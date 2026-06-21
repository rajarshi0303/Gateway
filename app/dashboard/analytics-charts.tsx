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
import { TrendingUp } from "lucide-react";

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
import { formatCostUsd } from "@/lib/utils";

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
  children,
}: {
  title: string;
  description: string;
  height?: number;
  headerRight?: React.ReactNode;
  isEmpty?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card className="relative overflow-hidden transition-all duration-200 hover:shadow-md hover:shadow-black/8 dark:hover:shadow-black/25 bg-[#F7F3EE] border-[#CDB99F] dark:bg-card dark:border-border">
      <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-[#EDD9C8]/20 via-transparent to-transparent dark:from-primary/4" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-[#92400E]/45 to-transparent dark:via-primary/60" />
      <CardHeader className="gap-1 pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-sm font-semibold tracking-tight text-[#2C2C2C] dark:text-card-foreground">
              {title}
            </CardTitle>
            <CardDescription className="text-xs text-[#999999] dark:text-muted-foreground">{description}</CardDescription>
          </div>
          {headerRight}
        </div>
      </CardHeader>
      <CardContent className="pb-5 pt-1">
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
  return (
    <ChartCard
      title="Cost over time"
      description="Total spend per bucket (USD)."
      isEmpty={empty}
    >
      <AreaChart
        data={data}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
      >
        <AreaGradient id="costFill" color="var(--chart-line)" opacity={0.45} />
        <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
        <XAxis
          dataKey="bucket"
          tickFormatter={(v) => formatBucket(v, bucket)}
          {...axisProps}
        />
        <YAxis
          tickFormatter={(v) => formatCostUsd(Number(v))}
          width={72}
          {...axisProps}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          labelFormatter={(v) => formatBucket(String(v), bucket)}
          formatter={(value) => [formatCostUsd(Number(value)), "Cost"]}
          cursor={{ stroke: "var(--chart-line)", strokeWidth: 1, strokeOpacity: 0.5 }}
        />
        <Area
          type="monotone"
          dataKey="cost"
          stroke="var(--chart-line)"
          strokeWidth={2.5}
          fill="url(#costFill)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0, fill: "var(--chart-line)" }}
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
  return (
    <ChartCard
      title="Requests over time"
      description="Request volume per bucket — failures and rate limits highlighted."
      isEmpty={empty}
      headerRight={!empty ? (
        <div className="flex shrink-0 items-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2 rounded-sm" style={{ background: "var(--chart-success)" }} />
            OK
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2 rounded-sm" style={{ background: "var(--chart-error)" }} />
            Errors
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2 rounded-sm" style={{ background: "var(--chart-warning)" }} />
            Rate limited
          </span>
        </div>
      ) : undefined}
    >
      <BarChart
        data={rows}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
      >
        <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
        <XAxis
          dataKey="bucket"
          tickFormatter={(v) => formatBucket(v, bucket)}
          {...axisProps}
        />
        <YAxis
          tickFormatter={(v) => numberFormatter.format(Number(v))}
          width={48}
          {...axisProps}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: "var(--muted)", opacity: 0.4 }}
          labelFormatter={(v) => formatBucket(String(v), bucket)}
          formatter={(value, name) => [
            numberFormatter.format(Number(value)),
            REQUEST_SERIES_LABELS[String(name)] ?? String(name),
          ]}
        />
        <Bar
          dataKey="successful"
          stackId="a"
          fill="var(--chart-success)"
          stroke="var(--card)"
          strokeWidth={1}
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey="other_errors"
          stackId="a"
          fill="var(--chart-error)"
          stroke="var(--card)"
          strokeWidth={1}
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey="rate_limited"
          stackId="a"
          fill="var(--chart-warning)"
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
  return (
    <ChartCard
      title="Latency trend"
      description="Average upstream latency per bucket (ms)."
      isEmpty={empty}
    >
      <AreaChart
        data={data}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
      >
        <AreaGradient id="latencyFill" color="var(--chart-line)" opacity={0.30} />
        <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
        <XAxis
          dataKey="bucket"
          tickFormatter={(v) => formatBucket(v, bucket)}
          {...axisProps}
        />
        <YAxis
          tickFormatter={(v) =>
            numberFormatter.format(Math.round(Number(v)))
          }
          width={56}
          {...axisProps}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          labelFormatter={(v) => formatBucket(String(v), bucket)}
          formatter={(value) => [
            `${numberFormatter.format(Math.round(Number(value)))} ms`,
            "Avg latency",
          ]}
          cursor={{ stroke: "var(--chart-line)", strokeWidth: 1, strokeOpacity: 0.4 }}
        />
        <Area
          type="monotone"
          dataKey="avg_latency"
          stroke="var(--chart-line)"
          strokeWidth={2.5}
          fill="url(#latencyFill)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0, fill: "var(--chart-line)" }}
          connectNulls
        />
      </AreaChart>
    </ChartCard>
  );
}

const FAILURE_BAR_FILL = "var(--chart-error)";

const STATUS_CODE_COLORS: Record<string, string> = {
  "Rate limited (429)": "var(--chart-warning)",
  "Client (4xx)": "var(--chart-error)",
  "Server (5xx)": "var(--chart-5)",
  "No response": "var(--chart-3)",
};

type FailureMode = "type" | "status" | "model";

const FAILURE_DESCRIPTIONS: Record<FailureMode, string> = {
  type: "Failed requests grouped by failure class.",
  status: "Whose fault: throttling, your request, or the provider.",
  model: "Share of each model's requests that failed.",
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

  return (
    <Card className="relative overflow-hidden transition-all duration-200 hover:shadow-md hover:shadow-black/8 dark:hover:shadow-black/25 bg-[#F7F3EE] border-[#CDB99F] dark:bg-card dark:border-border">
      <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-[#EDD9C8]/20 via-transparent to-transparent dark:from-primary/4" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-[#92400E]/45 to-transparent dark:via-primary/60" />
      <CardHeader className="gap-1 pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-sm font-semibold tracking-tight text-[#2C2C2C] dark:text-card-foreground">
              Failures
            </CardTitle>
            <CardDescription className="text-xs text-[#999999] dark:text-muted-foreground">
              {FAILURE_DESCRIPTIONS[mode]}
            </CardDescription>
          </div>
          <Select
            value={mode}
            onValueChange={(v) => setMode(v as FailureMode)}
          >
            <SelectTrigger
              size="sm"
              className="h-7 w-36 text-xs"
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
        </div>
      </CardHeader>
      <CardContent className="pb-5 pt-1">
        {rows.length === 0 ? (
          <EmptyChart height={260} />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 4, right: 12, left: 8, bottom: 4 }}
            >
              <CartesianGrid horizontal={false} stroke="var(--border)" strokeOpacity={0.6} />
              <XAxis
                type="number"
                unit={isRate ? "%" : undefined}
                allowDecimals={isRate}
                tickFormatter={(v) =>
                  isRate
                    ? Number(v).toFixed(0)
                    : numberFormatter.format(Number(v))
                }
                {...axisProps}
              />
              <YAxis
                type="category"
                dataKey="key"
                width={140}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                formatter={(value, _name, item) => {
                  if (isRate) {
                    const p = item?.payload as FailureRow | undefined;
                    return [
                      `${Number(value).toFixed(1)}%  (${numberFormatter.format(p?.errors ?? 0)} / ${numberFormatter.format(p?.requests ?? 0)})`,
                      "Error rate",
                    ];
                  }
                  return [numberFormatter.format(Number(value)), "Requests"];
                }}
              />
              <Bar
                dataKey="value"
                fill={FAILURE_BAR_FILL}
                radius={[0, 4, 4, 0]}
              >
                {rows.map((row) => (
                  <Cell
                    key={row.key}
                    fill={row.fill ?? FAILURE_BAR_FILL}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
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

  return (
    <Card className="relative overflow-hidden transition-all duration-200 hover:shadow-md hover:shadow-black/8 dark:hover:shadow-black/25 bg-[#F7F3EE] border-[#CDB99F] dark:bg-card dark:border-border">
      <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-[#EDD9C8]/20 via-transparent to-transparent dark:from-primary/4" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-[#92400E]/45 to-transparent dark:via-primary/60" />
      <CardHeader className="gap-1 pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-sm font-semibold tracking-tight text-[#2C2C2C] dark:text-card-foreground">
              {MEASURE_LABELS[measure]} by {DIMENSION_LABELS[dimension]}
            </CardTitle>
            <CardDescription className="text-xs text-[#999999] dark:text-muted-foreground">
              {isCost
                ? "Spend attributed by dimension (USD)."
                : "Request volume attributed by dimension."}
            </CardDescription>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Select
              value={measure}
              onValueChange={(v) => setMeasure(v as Measure)}
            >
              <SelectTrigger
                size="sm"
                className="h-7 w-24 text-xs"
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
                className="h-7 w-32 text-xs"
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
        </div>
      </CardHeader>
      <CardContent className="pb-5 pt-1">
        {rows.length === 0 ? (
          <EmptyChart height={260} />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 4, right: 12, left: 8, bottom: 4 }}
            >
              <CartesianGrid horizontal={false} stroke="var(--border)" strokeOpacity={0.6} />
              <XAxis
                type="number"
                allowDecimals={isCost}
                tickFormatter={(v) =>
                  isCost
                    ? formatCostUsd(Number(v))
                    : numberFormatter.format(Number(v))
                }
                {...axisProps}
              />
              <YAxis
                type="category"
                dataKey="key"
                width={120}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                formatter={(value) => [
                  isCost
                    ? formatCostUsd(Number(value))
                    : numberFormatter.format(Number(value)),
                  MEASURE_LABELS[measure],
                ]}
              />
              <Bar
                dataKey="value"
                fill="var(--chart-bar)"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
