# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start Next.js dev server on http://localhost:3000
- `npm run build` — production build
- `npm run start` — run the production build
- `npm run lint` — ESLint (flat config in `eslint.config.mjs`, extends `eslint-config-next`)

No test runner is configured.

## Stack

Next.js 16 (App Router) + React 19 + TypeScript, Tailwind v4 (PostCSS), shadcn/ui + Radix, TanStack Query/Table, Zustand, Zod, sonner. Auth via Clerk; data store via Supabase (server-side admin client only). Path alias `@/*` → repo root (see `tsconfig.json`).

## Architecture

This is the **frontend / BFF** for a multi-tenant API gateway product. It does not own most business data — it proxies to a separate backend service (`BACKEND_URL`) for gateway/API-key/provider-key/request-log operations, and uses Supabase directly only for user/org identity mirroring.

### Auth + tenancy flow

1. `proxy.ts` is the Clerk middleware (note: not the conventional `middleware.ts` filename — Next is configured to pick this up via the `matcher` config exported there). It:
   - Protects `/dashboard/*` (requires sign-in) and redirects to `/onboarding/create-organization` when the user has no active `orgId`.
   - Restricts `/dashboard/team/*` to `org:admin`.
   - Leaves `/invite/*` open so Clerk invitation links resolve.
2. After Clerk auth, server code calls `lib/sync-user.ts` (`syncUser`) and `lib/sync-organization.ts` to upsert the Clerk identity into Supabase `users` / `organizations` tables. These run with the **service role key** via `lib/supabase/admin.ts` — there is no anon/RLS client; treat the Supabase layer as trusted-server-only (the file uses `import "server-only"`).
3. All other data access goes through `lib/backend/client.ts` (`backend.get/post/delete`). It attaches the Clerk session token as `Authorization: Bearer <token>` and the remote backend is responsible for tenant scoping. `BackendError` carries status + parsed body so server actions can map it to user-facing messages.

### Server actions pattern

Each dashboard feature directory (e.g. `app/dashboard/api-keys/`, `app/dashboard/provider-keys/`) follows the same shape:

- `actions.ts` — `"use server"` actions that (a) re-check auth/role via `auth()` from Clerk, (b) validate FormData with a Zod schema from `lib/validations/*`, (c) call `backend.*`, (d) `revalidatePath` on success.
- `action-state.ts` — discriminated-union result types (`{ ok: true, ... } | { ok: false, error }`) consumed by `useActionState` in client components.
- `page.tsx` — server component that fetches initial data via `backend.get` and passes it to client table/form components.
- `*-table.tsx`, `*-form.tsx`, `create-*-dialog.tsx` — client components using TanStack Table + shadcn primitives.

When adding a new dashboard feature, mirror this structure rather than inventing a new pattern. Admin-only mutations must re-check `orgRole === "org:admin"` inside the action (the middleware check alone is not sufficient — server actions can be invoked directly).

### Database schema

**The Backend repo is the single source of truth for database migrations and seed data.** Add new numbered migrations there (`Backend/migrations/NNN_*.sql`), not here; the `migrations/` copy in this repo is legacy and no longer authoritative. Core tables: `users`, `organizations`, `provider_keys` (BYO LLM provider credentials), `gateway_api_keys` (keys this gateway issues to customers), `request_logs` (proxied LLM call history with token/metadata columns).

Seed tooling lives entirely in the Backend now (`Backend/seed/`, `Backend/scripts/seed.mjs`, and the `seed` / `seed:verify` npm scripts there). This repo has **no** seed files, scripts, or commands — run the seed from the Backend repo. `SUPABASE_DB_URL` is still used by this repo at runtime for the analytics aggregation (`lib/supabase/sql.ts`); it is unrelated to the seed.

### UI conventions

- shadcn components live under `components/ui/` and are owned by this repo (see `components.json`) — edit them directly when needed, don't wrap.
- Theme tokens are CSS variables in `app/globals.css`; Tailwind v4 reads them directly (no `tailwind.config.*` file).
- Toast via `sonner` (`Toaster` mounted in root layout); tooltips via the global `TooltipProvider` in `app/layout.tsx`.
- Clerk components are themed with `@clerk/ui` `shadcn` theme — pass `appearance={{ theme: shadcn }}` if mounting new Clerk widgets.

## Project structure

```
app/
  layout.tsx, providers.tsx       # Clerk + TanStack Query + Tooltip + Toaster providers
  page.tsx                        # marketing/landing
  sign-in/, sign-up/              # Clerk catch-all routes
  invite/accept/                  # invitation acceptance (unprotected)
  onboarding/create-organization/ # forced when user has no orgId
  dashboard/
    layout.tsx, page.tsx          # sidebar shell + overview
    account/                      # profile, password, emails, delete (server actions)
    api-keys/                     # gateway-issued keys (create/revoke)
    provider-keys/                # BYO LLM provider creds
    request-logs/                 # proxied request history table
    team/                         # org members + invites (admin-only)
    docs/                         # in-app docs with code-block component
components/
  dashboard-sidebar.tsx, data-table.tsx
  ui/                             # shadcn primitives (owned, editable)
lib/
  backend/client.ts               # authed fetch to BACKEND_URL
  supabase/admin.ts               # service-role client (server-only)
  sync-user.ts, sync-organization.ts
  validations/                    # Zod schemas per feature
  utils.ts                        # cn() etc
hooks/use-mobile.ts
migrations/                       # numbered .sql files (applied externally)
proxy.ts                          # Clerk middleware (not middleware.ts)
Spec/Skills.txt
```

## Dependencies

**Runtime:** `next` 16, `react` 19, `@clerk/nextjs` + `@clerk/ui`, `@supabase/ssr` + `@supabase/supabase-js`, `@tanstack/react-query`, `@tanstack/react-table`, `@tanstack/react-virtual`, `radix-ui`, `lucide-react`, `shadcn`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`, `next-themes`, `sonner`, `zod`, `zustand`.

**Dev:** `typescript` 5, `eslint` 9 + `eslint-config-next`, `tailwindcss` 4 + `@tailwindcss/postcss`, `@types/node`, `@types/react`, `@types/react-dom`.

## Environment variables

Required for the app to boot:

- `BACKEND_URL` — base URL of the gateway backend (no trailing slash needed; `lib/backend/client.ts` trims it).
- `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — service-role access for `syncUser`/`syncOrganization`. **Never** expose the service role key to the client.
- `SUPABASE_DB_URL` — direct Postgres connection string (use the Supabase **transaction pooler**, port 6543) for the inline analytics aggregation in `app/api/analytics/route.ts` (`lib/supabase/sql.ts`). Carries the DB password; **server-only**, never expose to the client.
- Clerk: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` (standard Clerk env names).

## Feature documentation

`documentation/Frontend_Features.html` is a self-contained, human-readable catalog of every shipped frontend feature, grouped into four sections: **User Experience** (app shell, landing, auth/onboarding, account, team), **Platform** (API keys, provider keys, routing policies, guardrails, cost governance, cost forecast, request logs, dashboard analytics, settings), **Playground** (chat completions, responses API, settings/templates/inspect/code, compare), and **Engineering** (in-app docs, BFF API routes, frontend infrastructure).

**Keep it current.** This file does not auto-generate — it must be updated by hand whenever the frontend's feature surface changes. As part of the same change (not a follow-up), update it when you:

- Add, remove, or rename a dashboard feature or page (e.g. a new `app/dashboard/*` directory) — add/edit the matching `<h3 class="section-title">` card under the correct `<h2>` group.
- Materially change what an existing feature does (new capability, changed flow, removed option) — revise that feature's card so the description still matches behavior.
- Add or change a BFF API route (`app/api/*`) — reflect it in the **BFF API Routes** card.
- Change cross-cutting infrastructure (auth/tenancy, providers, theming, the env vars above) — reflect it in the **Frontend Infrastructure** card.

When editing, match the existing HTML structure and styling (section comments like `<!-- Feature -->`, `<h3 class="section-title">`, the same card markup) — don't restructure the document or introduce new patterns. If a code change leaves this doc stale, that's an incomplete change.

## Development guidelines

You are working in a production-grade, multi-tenant codebase. Prioritize
correctness, simplicity, maintainability, and minimal blast radius.

**Before changing anything**

- Read the relevant files first. Understand the existing architecture and
  patterns (see Architecture above) before editing.
- Don't assume requirements, behavior, or edge cases. If something is
  ambiguous, ask — don't guess.
- For non-trivial changes, briefly restate your understanding and surface
  assumptions, risks, tradeoffs, and affected areas before starting.

**When writing the change**

- Make the smallest change that fully solves the problem (KISS/YAGNI).
  Preserve existing behavior unless the task is to change it.
- Reuse existing patterns and utilities before introducing new abstractions
  (DRY). For dashboard features, mirror the server-actions pattern; reuse
  `backend.*`, the Zod schemas in `lib/validations/`, and `cn()`.
- No unrelated refactors, speculative features, or new dependencies without
  asking first.
- Verify types, Zod schemas, backend contracts, and DB columns/migrations
  before relying on them — don't assume a field exists.

**Correctness & errors**

- Handle errors explicitly. Never silently swallow a failure. Map
  `BackendError` to a user-facing message rather than letting it surface raw.
- Fix root causes, not symptoms.
- Re-check auth/role inside server actions (`org:admin` for admin mutations) —
  middleware alone is not sufficient.
