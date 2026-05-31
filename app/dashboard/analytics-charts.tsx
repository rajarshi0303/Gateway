"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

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

// Shape returned by GET /api/analytics (analytics_overview RPC). Numeric fields
// arrive as JSON numbers; bucket is an ISO timestamp at the start of the bucket.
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
  // Headline metrics over the preceding equal-length window, for KPI deltas.
  summary_prev: {
    total_requests: number;
    total_cost: number;
    avg_latency: number;
    total_tokens: number;
    error_count: number;
  };
  // Failure attribution by HTTP status class. no_response = error with no HTTP
  // status (timeout/network).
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
    // null on buckets with no traffic — the latency line breaks rather than
    // dropping to a phantom 0 ms (the series is gap-filled server-side).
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
  // Failure attribution by model, ordered by absolute failures (not cost like
  // `models`), so a high-failure-rate but cheap/low-volume model still appears.
  // Optional: added in migration 021, so a pre-021 RPC response omits it.
  model_errors?: Array<{ model: string; requests: number; errors: number }>;
  errors: Array<{ error_type: string; requests: number }>;
  by_env: Array<DimensionRow>;
  by_feature: Array<DimensionRow>;
  // The priciest single requests in the range (runaway-prompt debugging).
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
  // Available values for each filter dropdown, computed over the date range
  // before filters are applied — so the dropdowns stay populated while filtered.
  facets: {
    providers: string[];
    models: string[];
    envs: string[];
    features: string[];
  };
};

// Latest rate-limit header snapshot for one provider (last hour). Any field can
// be null when the provider didn't send that limiter. Percentages are derived
// client-side as remaining / limit.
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

// A metadata-grouped breakdown row (env or feature). `key` is the dimension
// value, or '(unset)' for rows that weren't tagged.
export type DimensionRow = {
  key: string;
  requests: number;
  cost: number;
  tokens: number;
};

// Bucket granularity drives x-axis tick formatting (hour labels vs day labels).
export type Bucket = "hour" | "day";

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
  return bucket === "hour" ? hourFormatter.format(date) : dayFormatter.format(date);
}

// The time series is gap-filled (every bucket present, quiet ones zeroed), so
// `length === 0` no longer means "no data". A range has real activity only if
// some bucket saw a request; otherwise the charts show the empty state.
function hasActivity(data: AnalyticsResponse["timeseries"]): boolean {
  return data.some((d) => d.requests > 0);
}

function formatCost(value: number): string {
  if (value === 0) return "$0";
  if (value < 0.01) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(4)}`;
}

// "rate_limit" → "Rate limit" for display.
function humanize(value: string): string {
  const spaced = value.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

// Theme-aware tooltip box. recharts' default is hard-coded white; pointing the
// inline styles at the popover tokens keeps it correct in dark mode.
const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  color: "var(--popover-foreground)",
  fontSize: 12,
} as const;

const axisProps = {
  stroke: "var(--muted-foreground)",
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={240}>
          {children}
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function EmptyChart({ height = 240 }: { height?: number }) {
  return (
    <div
      className="flex items-center justify-center text-sm text-muted-foreground"
      style={{ height }}
    >
      No data in this range.
    </div>
  );
}

export function CostOverTimeChart({
  data,
  bucket,
}: {
  data: AnalyticsResponse["timeseries"];
  bucket: Bucket;
}) {
  return (
    <ChartCard title="Cost over time" description="Total spend per bucket (USD).">
      {!hasActivity(data) ? (
        <EmptyChart />
      ) : (
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="bucket"
            tickFormatter={(v) => formatBucket(v, bucket)}
            {...axisProps}
          />
          <YAxis tickFormatter={(v) => formatCost(Number(v))} width={70} {...axisProps} />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(v) => formatBucket(String(v), bucket)}
            formatter={(value) => [formatCost(Number(value)), "Cost"]}
          />
          <Area
            type="monotone"
            dataKey="cost"
            stroke="var(--chart-2)"
            fill="var(--chart-1)"
            strokeWidth={2}
          />
        </AreaChart>
      )}
    </ChartCard>
  );
}

// Series labels for the stacked request-volume tooltip. Keyed by the synthetic
// dataKeys derived below (not the raw timeseries fields).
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
  // Decompose each bucket's total into disjoint segments so the stack sums to
  // `requests` exactly. `errors` ⊇ `rate_limited` (a 429 is an error), so peel
  // the 429s out of the error slice to avoid double-counting. If the backend
  // ever logs a 429 with status='ok', `rate_limited` can exceed `errors`; we
  // also peel that excess out of `successful` so the stack never overshoots
  // `requests` regardless of whether that invariant holds.
  const rows = data.map((d) => {
    const otherErrors = Math.max(0, d.errors - d.rate_limited);
    const successful = Math.max(0, d.requests - otherErrors - d.rate_limited);
    return { ...d, successful, other_errors: otherErrors };
  });
  return (
    <ChartCard
      title="Requests over time"
      description="Request volume per bucket — failures and rate limits highlighted."
    >
      {!hasActivity(data) ? (
        <EmptyChart />
      ) : (
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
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
            cursor={{ fill: "var(--muted)" }}
            labelFormatter={(v) => formatBucket(String(v), bucket)}
            formatter={(value, name) => [
              numberFormatter.format(Number(value)),
              REQUEST_SERIES_LABELS[String(name)] ?? String(name),
            ]}
          />
          <Bar dataKey="successful" stackId="a" fill="var(--chart-2)" radius={[0, 0, 0, 0]} />
          <Bar dataKey="other_errors" stackId="a" fill="var(--destructive)" radius={[0, 0, 0, 0]} />
          <Bar dataKey="rate_limited" stackId="a" fill="var(--chart-4)" radius={[2, 2, 0, 0]} />
        </BarChart>
      )}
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
  return (
    <ChartCard
      title="Latency trend"
      description="Average upstream latency per bucket (ms)."
    >
      {!hasActivity(data) ? (
        <EmptyChart />
      ) : (
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="bucket"
            tickFormatter={(v) => formatBucket(v, bucket)}
            {...axisProps}
          />
          <YAxis
            tickFormatter={(v) => numberFormatter.format(Math.round(Number(v)))}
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
          />
          <Line
            type="monotone"
            dataKey="avg_latency"
            stroke="var(--chart-3)"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      )}
    </ChartCard>
  );
}

const STATUS_CODE_COLORS: Record<string, string> = {
  "Rate limited (429)": "var(--chart-2)",
  "Client (4xx)": "var(--chart-4)",
  "Server (5xx)": "var(--destructive)",
  "No response": "var(--muted-foreground)",
};

// Unified failure breakdown: the same set of failed requests, cut three ways.
//   By type   → normalized failure class (rate_limit, timeout, … from migration
//               015), the most actionable single view.
//   By status → HTTP status class (whose fault: throttling / client / provider).
//   By model  → each model's failure *rate* (raw counts ride along in the
//               tooltip so a 1/2 = 50% spike reads as low-volume, not systemic).
// Toggling the lens replaces what were three separate cards.
type FailureMode = "type" | "status" | "model";

const FAILURE_DESCRIPTIONS: Record<FailureMode, string> = {
  type: "Failed requests grouped by failure class.",
  status: "Whose fault: throttling, your request, or the provider.",
  model: "Share of each model's requests that failed.",
};

type FailureRow = {
  key: string;
  value: number;
  color?: string;
  errors?: number;
  requests?: number;
};

export function FailuresChart({ data }: { data: AnalyticsResponse }) {
  const [mode, setMode] = useState<FailureMode>("type");

  // "model" is a percentage; the other two are raw counts. This flips axis units
  // and the tooltip format below.
  const isRate = mode === "model";

  const rows: FailureRow[] = (() => {
    switch (mode) {
      case "type":
        return data.errors
          .map((d) => ({ key: humanize(d.error_type), value: d.requests }))
          .sort((a, b) => b.value - a.value);
      case "status":
        return [
          { key: "Rate limited (429)", value: data.status_codes.rate_limited },
          { key: "Client (4xx)", value: data.status_codes.client_4xx },
          { key: "Server (5xx)", value: data.status_codes.server_5xx },
          { key: "No response", value: data.status_codes.no_response },
        ]
          .filter((r) => r.value > 0)
          .map((r) => ({ ...r, color: STATUS_CODE_COLORS[r.key] }));
      case "model":
        // Prefer `model_errors` (top failures, any cost) so a cheap model that
        // fails a lot isn't hidden. Fall back to `models` (top 10 by cost, which
        // also carries per-model `errors`) when the response predates migration
        // 021 — keeps this view populated regardless of migration state.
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
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Failures</CardTitle>
          <CardDescription>{FAILURE_DESCRIPTIONS[mode]}</CardDescription>
        </div>
        <Select value={mode} onValueChange={(v) => setMode(v as FailureMode)}>
          <SelectTrigger size="sm" className="w-36" aria-label="Break down by">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="type">By type</SelectItem>
            <SelectItem value="status">By status code</SelectItem>
            <SelectItem value="model">By model</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={240}>
          {rows.length === 0 ? (
            <EmptyChart />
          ) : (
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 4, right: 8, left: 8, bottom: 4 }}
            >
              <CartesianGrid horizontal={false} stroke="var(--border)" />
              <XAxis
                type="number"
                unit={isRate ? "%" : undefined}
                allowDecimals={isRate}
                tickFormatter={(v) =>
                  isRate ? Number(v).toFixed(0) : numberFormatter.format(Number(v))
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
                cursor={{ fill: "var(--muted)" }}
                formatter={(value, _name, item) => {
                  if (isRate) {
                    const p = item?.payload as FailureRow | undefined;
                    return [
                      `${Number(value).toFixed(1)}%  (${numberFormatter.format(
                        p?.errors ?? 0,
                      )} / ${numberFormatter.format(p?.requests ?? 0)})`,
                      "Error rate",
                    ];
                  }
                  return [numberFormatter.format(Number(value)), "Requests"];
                }}
              />
              <Bar dataKey="value" fill="var(--destructive)" radius={[0, 4, 4, 0]}>
                {mode === "status"
                  ? rows.map((r) => <Cell key={r.key} fill={r.color} />)
                  : null}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

// Attribution: a chosen measure grouped by a chosen dimension. Feature/
// Environment come from metadata; Model/Provider reuse the existing breakdowns.
// The measure toggle (Cost / Requests) replaces the old standalone
// provider-distribution and top-models charts — both were just request counts
// by provider/model, i.e. this card's "Requests" measure. Answers "what is
// driving my spend / my traffic?".
//
// Note: Tokens is intentionally not offered — the `providers` source carries
// only requests + cost (no token total), so a Tokens measure would be blank for
// the provider dimension. Adding it needs a token column on the providers RPC.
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

  // Normalise every source to { key, cost, requests }, project to the active
  // measure, and show the largest first.
  const source = (() => {
    switch (dimension) {
      case "feature":
        return data.by_feature.map((d) => ({ key: d.key, cost: d.cost, requests: d.requests }));
      case "env":
        return data.by_env.map((d) => ({ key: d.key, cost: d.cost, requests: d.requests }));
      case "model":
        return data.models.map((d) => ({ key: d.model, cost: d.cost, requests: d.requests }));
      case "provider":
        return data.providers.map((d) => ({ key: d.provider, cost: d.cost, requests: d.requests }));
    }
  })();

  const isCost = measure === "cost";
  const rows = source
    .map((d) => ({ key: d.key, value: isCost ? d.cost : d.requests }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
        <div className="flex flex-col gap-1.5">
          <CardTitle>
            {MEASURE_LABELS[measure]} by {DIMENSION_LABELS[dimension]}
          </CardTitle>
          <CardDescription>
            {isCost
              ? "Spend attributed by dimension (USD)."
              : "Request volume attributed by dimension."}
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Select value={measure} onValueChange={(v) => setMeasure(v as Measure)}>
            <SelectTrigger size="sm" className="w-28" aria-label="Measure">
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
            <SelectTrigger size="sm" className="w-36" aria-label="Group by">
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
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={240}>
          {rows.length === 0 ? (
            <EmptyChart />
          ) : (
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 4, right: 8, left: 8, bottom: 4 }}
            >
              <CartesianGrid horizontal={false} stroke="var(--border)" />
              <XAxis
                type="number"
                allowDecimals={isCost}
                tickFormatter={(v) =>
                  isCost ? formatCost(Number(v)) : numberFormatter.format(Number(v))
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
                cursor={{ fill: "var(--muted)" }}
                formatter={(value) => [
                  isCost
                    ? formatCost(Number(value))
                    : numberFormatter.format(Number(value)),
                  MEASURE_LABELS[measure],
                ]}
              />
              <Bar dataKey="value" fill="var(--chart-2)" radius={[0, 4, 4, 0]} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
