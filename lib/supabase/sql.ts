import "server-only";

import { Pool } from "pg";

// Direct Postgres connection to the Supabase database, used for read-only
// analytics aggregation that PostgREST / supabase-js cannot express
// (percentiles, GROUP BY over date_trunc, generate_series gap-fill,
// DISTINCT ON). The aggregation SQL lives inline in the route rather than in a
// stored function — see app/api/analytics/route.ts.
//
// Use the Supabase *transaction pooler* connection string (dashboard → Connect →
// Transaction pooler):
//   postgresql://postgres.<ref>:<pw>@aws-0-<region>.pooler.supabase.com:6543/postgres
// NOT the direct connection (db.<ref>.supabase.co:5432) — that host is IPv6-only
// and unreachable from many networks (ETIMEDOUT), and NOT the API URL
// (<ref>.supabase.co), which is the Cloudflare-fronted REST gateway, not the DB.
// The pooler host is IPv4-reachable and uses port 6543.
//
// Transaction-mode pooling is safe here because every query is a single
// self-contained statement (no session state, no multi-statement transactions,
// no named prepared statements).
//
// Server-only: the connection string carries the database password and must
// never reach the client (mirrors lib/supabase/admin.ts).

let pool: Pool | null = null;

export function getSqlPool(): Pool {
  if (pool) return pool;

  const connectionString = process.env.SUPABASE_DB_URL;
  if (!connectionString) {
    throw new Error("Missing SUPABASE_DB_URL");
  }

  pool = new Pool({
    connectionString,
    // Supabase requires TLS; the pooler presents a cert that isn't in the
    // default trust chain, so verification is relaxed (the same posture the
    // Supabase clients use). The connection itself is still encrypted.
    ssl: { rejectUnauthorized: false },
    max: 5,
    // Fail fast on an unreachable host (wrong host/port surfaces in ~10s as a
    // 500 instead of hanging the request until the OS socket timeout ~22s).
    connectionTimeoutMillis: 10_000,
  });

  return pool;
}
