import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSqlPool } from "@/lib/supabase/sql";

// This handler runs the analytics aggregation as a single inline SQL statement
// over a direct Postgres connection (lib/supabase/sql.ts), rather than calling
// a stored `analytics_overview()` function. The aggregation still happens in
// one round trip and returns one small fixed-shape JSON object — the browser
// never pulls raw rows, no matter how large request_logs grows.
//
// pg connects over the Node.js runtime, so pin it (route handlers can otherwise
// be inferred onto the Edge runtime, where pg's TCP sockets are unavailable).
export const runtime = "nodejs";

// Preset date ranges. The bucket granularity scales with the window so the
// time series stays small (≤24 hourly points for 24h, ≤90 daily points for
// 90d) regardless of how many rows are aggregated. 'hour'/'day' are the only
// values ever passed to date_trunc in the query below.
const RANGES = {
  "24h": { ms: 24 * 60 * 60 * 1000, bucket: "hour" },
  "7d": { ms: 7 * 24 * 60 * 60 * 1000, bucket: "day" },
  "30d": { ms: 30 * 24 * 60 * 60 * 1000, bucket: "day" },
  "90d": { ms: 90 * 24 * 60 * 60 * 1000, bucket: "day" },
} as const;

type RangeKey = keyof typeof RANGES;
const DEFAULT_RANGE: RangeKey = "7d";

function parseRange(raw: string | null): RangeKey {
  return raw && raw in RANGES ? (raw as RangeKey) : DEFAULT_RANGE;
}

// Analytics aggregation, run inline over a direct Postgres connection. The
// dashboard's data shape is whatever this jsonb object holds — see the
// AnalyticsResponse type in app/dashboard/analytics-charts.tsx. Positional binds:
//   $1 org_id  $2 from  $3 to  $4 bucket
//   $5 provider  $6 model  $7 env  $8 feature
// Filter/window params are cast explicitly so Postgres can resolve their types:
// $2/$3 ::timestamptz (window arithmetic + generate_series) and $5-$8 ::text
// (the `$n is null or col = $n` / jsonb_build_object shapes don't infer a type).
const ANALYTICS_QUERY = `
  with ranged as (
    select
      id, status, provider, model, cost_usd, latency_ms,
      input_tokens, total_tokens, cached_input_tokens,
      error_type, provider_status_code, metadata, started_at
    from public.request_logs
    where clerk_org_id = $1
      and started_at >= $2::timestamptz
      and started_at < $3::timestamptz
  ),
  logs as (
    select * from ranged
    where ($5::text is null or provider = $5::text)
      and ($6::text is null or model = $6::text)
      and ($7::text is null or metadata @> jsonb_build_object('env', $7::text))
      and ($8::text is null or metadata @> jsonb_build_object('feature', $8::text))
  ),
  -- Same filters over the preceding equal-length window, for KPI deltas.
  logs_prev as (
    select status, cost_usd, latency_ms, total_tokens
    from public.request_logs
    where clerk_org_id = $1
      and started_at >= $2::timestamptz - ($3::timestamptz - $2::timestamptz)
      and started_at < $2::timestamptz
      and ($5::text is null or provider = $5::text)
      and ($6::text is null or model = $6::text)
      and ($7::text is null or metadata @> jsonb_build_object('env', $7::text))
      and ($8::text is null or metadata @> jsonb_build_object('feature', $8::text))
  ),
  summary as (
    select
      count(*)::bigint                                   as total_requests,
      coalesce(sum(cost_usd), 0)                         as total_cost,
      coalesce(avg(latency_ms), 0)                       as avg_latency,
      coalesce(sum(total_tokens), 0)::bigint             as total_tokens,
      count(*) filter (where status = 'error')::bigint   as error_count,
      coalesce(sum(input_tokens), 0)::bigint             as total_input_tokens,
      coalesce(sum(cached_input_tokens), 0)::bigint      as cached_tokens,
      coalesce(percentile_cont(0.5) within group (order by latency_ms)
               filter (where status = 'ok'), 0)          as p50_latency,
      coalesce(percentile_cont(0.95) within group (order by latency_ms)
               filter (where status = 'ok'), 0)          as p95_latency,
      coalesce(percentile_cont(0.99) within group (order by latency_ms)
               filter (where status = 'ok'), 0)          as p99_latency,
      coalesce(sum(cost_usd) filter (where status = 'error'), 0)        as failed_cost,
      coalesce(sum(input_tokens) filter (where status = 'error'), 0)::bigint
                                                         as failed_input_tokens
    from logs
  ),
  summary_prev as (
    select
      count(*)::bigint                                   as total_requests,
      coalesce(sum(cost_usd), 0)                         as total_cost,
      coalesce(avg(latency_ms), 0)                       as avg_latency,
      coalesce(sum(total_tokens), 0)::bigint             as total_tokens,
      count(*) filter (where status = 'error')::bigint   as error_count
    from logs_prev
  ),
  status_codes as (
    select
      count(*) filter (where provider_status_code = 429)::bigint as rate_limited,
      count(*) filter (where provider_status_code between 400 and 499
                         and provider_status_code <> 429)::bigint as client_4xx,
      count(*) filter (where provider_status_code between 500 and 599)::bigint as server_5xx,
      count(*) filter (where status = 'error'
                         and provider_status_code is null)::bigint as no_response
    from logs
  ),
  -- Dense time series: a generate_series spine over the whole window, left-joined
  -- to the per-bucket aggregation so quiet buckets are present as zeros instead of
  -- being dropped. avg_latency is intentionally left NULL on empty buckets.
  timeseries as (
    select
      g.bucket                                                     as bucket,
      coalesce(b.requests, 0)                                      as requests,
      coalesce(b.cost, 0)                                          as cost,
      b.avg_latency                                                as avg_latency,
      coalesce(b.tokens, 0)                                        as tokens,
      coalesce(b.errors, 0)                                        as errors,
      coalesce(b.rate_limited, 0)                                  as rate_limited
    from generate_series(
           date_trunc($4, $2::timestamptz),
           date_trunc($4, $3::timestamptz),
           ('1 ' || $4)::interval
         ) as g(bucket)
    left join (
      select
        date_trunc($4, started_at)                                as bucket,
        count(*)::bigint                                          as requests,
        coalesce(sum(cost_usd), 0)                                as cost,
        coalesce(avg(latency_ms), 0)                              as avg_latency,
        coalesce(sum(total_tokens), 0)::bigint                    as tokens,
        count(*) filter (where status = 'error')::bigint          as errors,
        count(*) filter (where provider_status_code = 429)::bigint as rate_limited
      from logs
      group by 1
    ) b on b.bucket = g.bucket
    order by g.bucket
  ),
  providers as (
    select provider, count(*)::bigint as requests, coalesce(sum(cost_usd), 0) as cost
    from logs group by provider order by cost desc
  ),
  models as (
    select model, count(*)::bigint as requests,
           count(*) filter (where status = 'error')::bigint as errors,
           coalesce(sum(total_tokens), 0)::bigint as tokens,
           coalesce(sum(cost_usd), 0) as cost
    from logs group by model order by cost desc limit 10
  ),
  -- Failure attribution by model, ordered by ABSOLUTE failures (not cost), so a
  -- cheap/low-volume model with a high failure rate still surfaces. Only models
  -- that actually failed; error rate = errors / requests is derived client-side.
  model_errors as (
    select model,
           count(*)::bigint                                 as requests,
           count(*) filter (where status = 'error')::bigint as errors
    from logs
    group by model
    having count(*) filter (where status = 'error') > 0
    order by errors desc
    limit 10
  ),
  errors as (
    select coalesce(error_type, 'unknown') as error_type, count(*)::bigint as requests
    from logs where status = 'error' group by 1 order by requests desc
  ),
  by_env as (
    select coalesce(nullif(metadata->>'env', ''), '(unset)') as key,
           count(*)::bigint as requests,
           coalesce(sum(cost_usd), 0) as cost,
           coalesce(sum(total_tokens), 0)::bigint as tokens
    from logs group by 1 order by cost desc
  ),
  by_feature as (
    select coalesce(nullif(metadata->>'feature', ''), '(unset)') as key,
           count(*)::bigint as requests,
           coalesce(sum(cost_usd), 0) as cost,
           coalesce(sum(total_tokens), 0)::bigint as tokens
    from logs group by 1 order by cost desc limit 10
  ),
  expensive as (
    select id, started_at, provider, model, status,
           cost_usd, total_tokens, latency_ms
    from logs
    order by cost_usd desc nulls last, total_tokens desc
    limit 10
  ),
  rate_limited_by_provider as (
    select provider, count(*)::bigint as count
    from logs where provider_status_code = 429
    group by provider order by count desc
  ),
  headroom as (
    select distinct on (provider)
      provider,
      model,
      started_at                                                as captured_at,
      nullif(rate_limit->'requests'->>'limit', '')::numeric     as requests_limit,
      nullif(rate_limit->'requests'->>'remaining', '')::numeric as requests_remaining,
      nullif(rate_limit->'tokens'->>'limit', '')::numeric       as tokens_limit,
      nullif(rate_limit->'tokens'->>'remaining', '')::numeric   as tokens_remaining,
      coalesce(rate_limit->'tokens'->>'resetAt',
               rate_limit->'requests'->>'resetAt')              as reset_at
    from public.request_logs
    where clerk_org_id = $1
      and rate_limit is not null
      and started_at >= now() - interval '1 hour'
      and ($5::text is null or provider = $5::text)
      and ($6::text is null or model = $6::text)
    order by provider, started_at desc
  )
  select jsonb_build_object(
    'summary',      (select to_jsonb(s) from summary s),
    'summary_prev', (select to_jsonb(sp) from summary_prev sp),
    'status_codes', (select to_jsonb(sc) from status_codes sc),
    'timeseries',   coalesce((select jsonb_agg(t) from timeseries t), '[]'::jsonb),
    'providers',    coalesce((select jsonb_agg(p) from providers p), '[]'::jsonb),
    'models',       coalesce((select jsonb_agg(m) from models m), '[]'::jsonb),
    'model_errors', coalesce((select jsonb_agg(me) from model_errors me), '[]'::jsonb),
    'errors',       coalesce((select jsonb_agg(e) from errors e), '[]'::jsonb),
    'by_env',       coalesce((select jsonb_agg(en) from by_env en), '[]'::jsonb),
    'by_feature',   coalesce((select jsonb_agg(f) from by_feature f), '[]'::jsonb),
    'expensive',    coalesce((select jsonb_agg(x) from expensive x), '[]'::jsonb),
    'rate_limited', jsonb_build_object(
      'total', (select coalesce(sum(count), 0) from rate_limited_by_provider),
      'by_provider', coalesce(
        (select jsonb_agg(r) from rate_limited_by_provider r), '[]'::jsonb)
    ),
    'headroom', coalesce((select jsonb_agg(h) from headroom h), '[]'::jsonb),
    'facets', jsonb_build_object(
      'providers', (select coalesce(jsonb_agg(v order by v), '[]'::jsonb)
                    from (select distinct provider v from ranged) s),
      'models',    (select coalesce(jsonb_agg(v order by v), '[]'::jsonb)
                    from (select distinct model v from ranged) s),
      'envs',      (select coalesce(jsonb_agg(v order by v), '[]'::jsonb)
                    from (select distinct metadata->>'env' v from ranged
                          where nullif(metadata->>'env', '') is not null) s),
      'features',  (select coalesce(jsonb_agg(v order by v), '[]'::jsonb)
                    from (select distinct metadata->>'feature' v from ranged
                          where nullif(metadata->>'feature', '') is not null) s)
    )
  ) as result;
`;

export async function GET(request: Request) {
  // Re-check auth at the data boundary: only signed-in users with an active
  // org may read analytics, and the org is taken from the verified session —
  // never from the client — then passed straight into the query's row filter.
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const range = parseRange(searchParams.get("range"));
  const { ms, bucket } = RANGES[range];

  const to = new Date();
  const from = new Date(to.getTime() - ms);

  // Optional metadata filters — absent params stay null (no filter). Each is
  // applied to every metric so the whole dashboard re-scopes to the slice.
  const filter = (key: string) => searchParams.get(key) || null;

  try {
    const { rows } = await getSqlPool().query(ANALYTICS_QUERY, [
      orgId,
      from.toISOString(),
      to.toISOString(),
      bucket,
      filter("provider"),
      filter("model"),
      filter("env"),
      filter("feature"),
    ]);

    // jsonb_build_object always returns exactly one row; `result` is the parsed
    // analytics object (pg decodes jsonb to a JS value).
    return NextResponse.json(rows[0]?.result ?? null);
  } catch (error) {
    console.error("[GET /api/analytics] analytics query failed", error);
    return NextResponse.json(
      { error: "Failed to load analytics." },
      { status: 500 },
    );
  }
}
