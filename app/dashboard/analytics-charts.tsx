"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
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

function formatCost(value: number): string {
  if (value === 0) return "$0";
  if (value < 0.01) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(4)}`;
}

function humanize(value: string): string {
  const spaced = value.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

// ── Shared chart primitives ────────────────────────────────────────────────────

const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  color: "var(--popover-foreground)",
  fontSize: 12,
  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
  padding: "8px 12px",
} as const;

const axisProps = {
  stroke: "var(--muted-foreground)",
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

// Reusable gradient defs — one per chart to keep IDs scoped.
function AreaGradient({
  id,
  color,
  opacity = 0.18,
}: {
  id: string;
  color: string;
  opacity?: number;
}) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={color} stopOpacity={opacity} />
        <stop offset="100%" stopColor={color} stopOpacity={0} />
      </linearGradient>
    </defs>
  );
}

// ── Chart card wrapper ─────────────────────────────────────────────────────────

function ChartCard({
  title,
  description,
  height = 260,
  headerRight,
  children,
}: {
  title: string;
  description: string;
  height?: number;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="gap-1 pb-1">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-sm font-semibold">{title}</CardTitle>
            <CardDescription className="text-xs">{description}</CardDescription>
          </div>
          {headerRight}
        </div>
      </CardHeader>
      <CardContent className="pb-4 pt-2">
        <ResponsiveContainer width="100%" height={height}>
          {children as React.ReactElement}
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function EmptyChart({ height = 260 }: { height?: number }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2"
      style={{ height }}
    >
      <TrendingUp className="size-7 text-muted-foreground/25" />
      <span className="text-xs text-muted-foreground/50">
        No data in this range
      </span>
    </div>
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
  if (!hasActivity(data)) {
    return (
      <ChartCard
        title="Cost over time"
        description="Total spend per bucket (USD)."
      >
        <EmptyChart />
      </ChartCard>
    );
  }
  return (
    <ChartCard
      title="Cost over time"
      description="Total spend per bucket (USD)."
    >
      <AreaChart
        data={data}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
      >
        <AreaGradient id="costFill" color="var(--chart-1)" opacity={0.2} />
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="bucket"
          tickFormatter={(v) => formatBucket(v, bucket)}
          {...axisProps}
        />
        <YAxis
          tickFormatter={(v) => formatCost(Number(v))}
          width={72}
          {...axisProps}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          labelFormatter={(v) => formatBucket(String(v), bucket)}
          formatter={(value) => [formatCost(Number(value)), "Cost"]}
          cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
        />
        <Area
          type="monotone"
          dataKey="cost"
          stroke="var(--chart-1)"
          strokeWidth={2}
          fill="url(#costFill)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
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

  if (!hasActivity(data)) {
    return (
      <ChartCard
        title="Requests over time"
        description="Request volume per bucket — failures and rate limits highlighted."
      >
        <EmptyChart />
      </ChartCard>
    );
  }
  return (
    <ChartCard
      title="Requests over time"
      description="Request volume per bucket — failures and rate limits highlighted."
    >
      <BarChart
        data={rows}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
      >
        <CartesianGrid vertical={false} stroke="var(--border)" />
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
          cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          labelFormatter={(v) => formatBucket(String(v), bucket)}
          formatter={(value, name) => [
            numberFormatter.format(Number(value)),
            REQUEST_SERIES_LABELS[String(name)] ?? String(name),
          ]}
        />
        <Bar
          dataKey="successful"
          stackId="a"
          fill="var(--chart-1)"
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey="other_errors"
          stackId="a"
          fill="var(--destructive)"
          fillOpacity={0.85}
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey="rate_limited"
          stackId="a"
          fill="var(--chart-4)"
          fillOpacity={0.9}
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
  if (!hasActivity(data)) {
    return (
      <ChartCard
        title="Latency trend"
        description="Average upstream latency per bucket (ms)."
      >
        <EmptyChart />
      </ChartCard>
    );
  }
  return (
    <ChartCard
      title="Latency trend"
      description="Average upstream latency per bucket (ms)."
    >
      <AreaChart
        data={data}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
      >
        <AreaGradient id="latencyFill" color="var(--chart-3)" opacity={0.15} />
        <CartesianGrid vertical={false} stroke="var(--border)" />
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
          cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
        />
        <Area
          type="monotone"
          dataKey="avg_latency"
          stroke="var(--chart-3)"
          strokeWidth={2}
          fill="url(#latencyFill)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
          connectNulls
        />
      </AreaChart>
    </ChartCard>
  );
}

// Status code colours: amber = rate-limit (warning), indigo = client 4xx
// (your fault), red = server 5xx (provider fault), muted = no response.
const STATUS_CODE_COLORS: Record<string, string> = {
  "Rate limited (429)": "var(--chart-4)",
  "Client (4xx)": "var(--chart-1)",
  "Server (5xx)": "var(--destructive)",
  "No response": "var(--muted-foreground)",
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
    <Card className="overflow-hidden">
      <CardHeader className="gap-1 pb-1">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-sm font-semibold">Failures</CardTitle>
            <CardDescription className="text-xs">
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
      <CardContent className="pb-4 pt-2">
        <ResponsiveContainer width="100%" height={260}>
          {rows.length === 0 ? (
            <EmptyChart />
          ) : (
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 4, right: 12, left: 8, bottom: 4 }}
            >
              <CartesianGrid horizontal={false} stroke="var(--border)" />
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
                cursor={{ fill: "var(--muted)", opacity: 0.5 }}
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
                fill="var(--destructive)"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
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
    <Card className="overflow-hidden">
      <CardHeader className="gap-1 pb-1">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-sm font-semibold">
              {MEASURE_LABELS[measure]} by {DIMENSION_LABELS[dimension]}
            </CardTitle>
            <CardDescription className="text-xs">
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
      <CardContent className="pb-4 pt-2">
        <ResponsiveContainer width="100%" height={260}>
          {rows.length === 0 ? (
            <EmptyChart />
          ) : (
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 4, right: 12, left: 8, bottom: 4 }}
            >
              <CartesianGrid horizontal={false} stroke="var(--border)" />
              <XAxis
                type="number"
                allowDecimals={isCost}
                tickFormatter={(v) =>
                  isCost
                    ? formatCost(Number(v))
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
                cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                formatter={(value) => [
                  isCost
                    ? formatCost(Number(value))
                    : numberFormatter.format(Number(value)),
                  MEASURE_LABELS[measure],
                ]}
              />
              <Bar
                dataKey="value"
                fill="var(--chart-1)"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
