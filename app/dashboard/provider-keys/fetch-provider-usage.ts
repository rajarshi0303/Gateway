import "server-only";

import { getSqlPool } from "@/lib/supabase/sql";
import type { ProviderName } from "@/lib/validations/provider-keys";
import {
  emptyProviderUsageMap,
  type ProviderUsageByProvider,
  type ProviderUsageDay,
} from "./provider-usage-types";

const PROVIDER_USAGE_QUERY = `
  with bounds as (
    select
      date_trunc('month', now() at time zone 'utc') as period_start,
      now() as period_end
  ),
  providers as (
    select unnest(array['openai', 'anthropic']::text[]) as provider
  ),
  spine as (
    select
      p.provider,
      g.bucket
    from providers p
    cross join generate_series(
      (select period_start from bounds),
      date_trunc('day', (select period_end from bounds)),
      interval '1 day'
    ) as g(bucket)
  ),
  agg as (
    select
      rl.provider,
      date_trunc('day', rl.started_at) as bucket,
      count(*)::int as requests,
      coalesce(sum(rl.cost_usd), 0)::float8 as cost
    from public.request_logs rl, bounds
    where rl.clerk_org_id = $1
      and rl.started_at >= bounds.period_start
      and rl.started_at < bounds.period_end
      and rl.provider in ('openai', 'anthropic')
    group by rl.provider, bucket
  )
  select
    s.provider,
    coalesce(sum(a.requests), 0)::int as total_requests,
    coalesce(sum(a.cost), 0)::float8 as total_cost,
    jsonb_agg(
      jsonb_build_object(
        'bucket', s.bucket,
        'requests', coalesce(a.requests, 0),
        'cost', coalesce(a.cost, 0)
      )
      order by s.bucket
    ) as series
  from spine s
  left join agg a
    on a.provider = s.provider
   and a.bucket = s.bucket
  group by s.provider
  order by s.provider;
`;

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function parseSeries(raw: unknown): ProviderUsageDay[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((point) => {
    const row = point as Record<string, unknown>;
    return {
      bucket: String(row.bucket ?? ""),
      requests: toNumber(row.requests),
      cost: toNumber(row.cost),
    };
  });
}

export async function fetchProviderUsage(
  orgId: string,
): Promise<{ usage: ProviderUsageByProvider; error: string | null }> {
  const usage = emptyProviderUsageMap();

  try {
    const { rows } = await getSqlPool().query<{
      provider: string;
      total_requests: number | string;
      total_cost: number | string;
      series: unknown;
    }>(PROVIDER_USAGE_QUERY, [orgId]);

    for (const row of rows) {
      if (row.provider !== "openai" && row.provider !== "anthropic") continue;
      usage[row.provider as ProviderName] = {
        totalRequests: toNumber(row.total_requests),
        totalCost: toNumber(row.total_cost),
        series: parseSeries(row.series),
      };
    }

    return { usage, error: null };
  } catch (err) {
    console.error("[fetchProviderUsage] query failed", err);
    return { usage, error: "Usage data unavailable." };
  }
}
