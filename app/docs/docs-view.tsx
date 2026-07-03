"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, AlertTriangle, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CodeBlock } from "@/components/code-block";
import { cn } from "@/lib/utils";
import { DocsNav, DocsMobileNav } from "./docs-nav";
import { DocsProgress } from "./docs-progress";
import { DocsToc } from "./docs-toc";
import { DocsPageChrome, DocsQuickstartHero } from "./docs-chrome";
import { handleDocsPageLinkClick, navigateToDocPage } from "./docs-navigation";
import { DOC_PAGES, PAGE_IDS, DEFAULT_PAGE, getPageSection } from "./docs-pages";
import { FEATURE_GUIDES } from "./doc-guides";
import { FEATURE_EXAMPLES } from "./doc-examples";
import { FeatureOverview } from "./feature-overview";
import { FeatureExamples } from "./feature-examples";

// The active page id, shared with every <Section> so non-active ones unmount.
const ActivePageContext = createContext<string>(DEFAULT_PAGE);

// --- Code samples ----------------------------------------------------------

const CONFIG_PY = `from openai import OpenAI
import os

client = OpenAI(
    base_url="http://localhost:5000/openai/v1",
    api_key=os.environ["AI_GATE_API_KEY"],
)`;

const OPENAI_HEADERS_TS = `await openai.chat.completions.create(
  {
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "Hi" }],
  },
  {
    headers: {
      "OpenAI-Organization": "org_abc123",
      "OpenAI-Project":      "proj_xyz789",
    },
  },
);`;

const REASONING_TS = `const completion = await openai.chat.completions.create({
  model: "o4-mini",
  messages: [
    { role: "user", content: "Plan a week-long trip to Tokyo." },
  ],
  reasoning_effort: "medium",
});`;

// Multi-provider routing
const ROUTING_NAMESPACED_TS = `await openai.chat.completions.create({
  model: "anthropic/claude-3-5-sonnet-latest",
  messages: [{ role: "user", content: "Hello" }],
});`;

const ROUTING_OPTIONS_TS = `await openai.chat.completions.create({
  provider_options: {
    anthropic: {
      thinking: { type: "enabled", budget_tokens: 4000 },
      top_k: 40,
      cache_control: { type: "ephemeral" },
    },
  },
  model: "claude-opus-4-5",
  messages: [{ role: "user", content: "Plan a complex refactor." }],
});`;

// Intelligent routing (V2) — feature routing policies
const AUTO_RESOLUTION_FLOW = `model: "auto"
↓
metadata.feature provided?
├── yes → Feature Routing Policy (if one exists)
└── no / no match → Default Routing Policy
↓
no policy at all → balanced default`;

// Worked example — a feature policy in action
const AUTO_EX_FEATURE_REQ = `{
  "model": "auto",
  "metadata": { "feature": "code_assistant" }
}`;

const AUTO_EX_FEATURE_POLICY = `Policy: code_assistant
  Goal:                 best_quality
  Required capabilities: reasoning, coding
  Preferred provider:    Anthropic`;

const AUTO_EX_FEATURE_FLOW = `load "code_assistant" policy
↓
filter to reasoning + coding capable
↓
prefer Anthropic, rank by best_quality
↓
claude-opus-4-8`;

const AUTO_EX_DEFAULT_REQ = `{
  "model": "auto"
}`;

const AUTO_EX_DEFAULT_FLOW = `no feature
↓
load Default Routing Policy
↓
rank by its goal → resolved model`;

const AUTO_EX_TOKEN = `Policy: docs
  Goal: cheapest
  Input tokens > 50000 → claude-sonnet-4-6`;

const AUTO_EX_TOKEN_FLOW = `estimate input tokens
↓
> 50000 → pin claude-sonnet-4-6
↓        (overrides the cheapest goal)
otherwise → rank by cheapest`;

const AUTO_EX_LOG = `{
  "requested_model": "auto",
  "model": "claude-opus-4-8",
  "routing_goal": "best_quality",
  "routing_reason": "highest quality score (96)"
}`;

// Circuit Breaker
const CB_RETRY_FLOW = `OpenAI
↓
Attempt 1 → 503
↓
Attempt 2 → 503
↓
Attempt 3 → 503
↓
Failure`;

const CB_OPEN_FLOW = `Request #1

OpenAI → 503
↓
Circuit Opens
↓
Fallback → Anthropic
↓
Success

Future requests:

OpenAI (Circuit Open)
↓
Skipped
↓
Anthropic
↓
Success`;

const CB_RECOVERY_FLOW = `OpenAI
↓
Success
↓
Circuit Closes`;

const CB_SHARED_FLOW = `User A
↓
OpenAI fails → Circuit Opens

User B
↓
OpenAI skipped → Uses fallback`;

// Responses API (OpenAI-only)
const RESPONSES_STREAM_TS = `const stream = await openai.responses.create({
  model: "gpt-4o-mini",
  input: "Tell me a short story.",
  stream: true,
});

for await (const event of stream) {
  if (event.type === "response.output_text.delta") {
    process.stdout.write(event.delta);
  }
}`;

// Cost in API responses
const COST_USD_TS = `const completion = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello!" }],
});

const usage = completion.usage as typeof completion.usage & { cost_usd?: number | null };
console.log(usage?.cost_usd ?? null);
console.log(usage?.total_tokens);`;

const GATEWAY_METADATA_SSE = `data: {"id":"chatcmpl-...","choices":[{"delta":{"content":"Hello"},...}]}

data: {"id":"chatcmpl-...","choices":[{"delta":{},"finish_reason":"stop",...}],"usage":{"prompt_tokens":10,"completion_tokens":5,"total_tokens":15}}

data: [DONE]

event: gateway_metadata
data: {"cost_usd":0.000020,"usage":{"prompt_tokens":10,"completion_tokens":5,"total_tokens":15,"cached_tokens":0}}`;

// --- Layout primitives -----------------------------------------------------

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  const active = useContext(ActivePageContext);
  if (id !== active) return null;

  const page = DOC_PAGES.find((p) => p.id === id);
  const section = page ? getPageSection(id) : undefined;
  const guide = FEATURE_GUIDES[id];
  const example = FEATURE_EXAMPLES[id];
  const eyebrow =
    section && page && page.group !== section.label
      ? `${section.label} · ${page.group}`
      : section?.label ?? page?.group;

  return (
    <section data-doc-page={id} className="flex flex-col gap-8">
      <header className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card to-brand-subtle/20 px-6 py-7 shadow-sm sm:px-8">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-brand via-brand-strong to-brand/20"
          aria-hidden
        />
        {eyebrow ? (
          <span className="text-[11px] font-semibold uppercase tracking-widest text-brand-strong">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </header>
      <div className="flex flex-col gap-10">
        {guide ? <FeatureOverview {...guide} /> : null}
        {example ? <FeatureExamples {...example} /> : null}
        {guide || example ? (
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-border/60" aria-hidden />
              <p className="shrink-0 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                More detail
              </p>
              <span className="h-px flex-1 bg-border/60" aria-hidden />
            </div>
            <div className="flex flex-col gap-6">{children}</div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">{children}</div>
        )}
      </div>
    </section>
  );
}

// Bottom-of-page prev / next navigation. Anchors flip the hash, which the
// shell listens for — same path as a sidebar click or a cross-link.
function PrevNext({ active }: { active: string }) {
  const idx = DOC_PAGES.findIndex((p) => p.id === active);
  const prev = idx > 0 ? DOC_PAGES[idx - 1] : null;
  const next = idx < DOC_PAGES.length - 1 ? DOC_PAGES[idx + 1] : null;

  if (!prev && !next) return null;

  return (
    <nav className="mt-8 grid grid-cols-1 gap-3 border-t border-border/60 pt-8 sm:grid-cols-2">
      {prev ? (
        <a
          href={`#${prev.id}`}
          onClick={(e) => {
            e.preventDefault();
            navigateToDocPage(prev.id);
          }}
          className="group flex flex-col gap-1.5 rounded-xl border border-border/60 bg-card/80 px-5 py-4 shadow-sm transition-all hover:border-brand-border/50 hover:bg-brand-subtle/20 hover:shadow-md"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            <ArrowLeft className="size-3 transition-transform group-hover:-translate-x-0.5" />
            Previous
          </span>
          <span className="text-sm font-semibold text-foreground">
            {prev.label}
          </span>
        </a>
      ) : (
        <span />
      )}
      {next ? (
        <a
          href={`#${next.id}`}
          onClick={(e) => {
            e.preventDefault();
            navigateToDocPage(next.id);
          }}
          className="group flex flex-col items-end gap-1.5 rounded-xl border border-border/60 bg-card/80 px-5 py-4 text-right shadow-sm transition-all hover:border-brand-border/50 hover:bg-brand-subtle/20 hover:shadow-md sm:col-start-2"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Next
            <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="text-sm font-semibold text-foreground">
            {next.label}
          </span>
        </a>
      ) : null}
    </nav>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-4 rounded-xl border border-border/50 bg-card/50 p-4">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-sm font-semibold text-brand-strong ring-1 ring-brand-border/30">
        {n}
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <div className="text-sm leading-relaxed text-muted-foreground">
          {children}
        </div>
      </div>
    </div>
  );
}

function ErrorRow({
  status,
  type,
  meaning,
  fix,
}: {
  status: string;
  type: string;
  meaning: string;
  fix: string;
}) {
  return (
    <div className="grid gap-2 rounded-xl border border-border/60 bg-card/60 px-4 py-3.5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
          {status}
        </span>
        <span className="font-mono text-xs text-muted-foreground">{type}</span>
      </div>
      <p className="text-sm font-medium text-foreground">{meaning}</p>
      <p className="text-xs leading-relaxed text-muted-foreground">{fix}</p>
    </div>
  );
}

function Callout({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warning";
  title?: string;
  children: React.ReactNode;
}) {
  const Icon = tone === "warning" ? AlertTriangle : Info;
  const styles =
    tone === "warning"
      ? "border-amber-500/25 bg-amber-500/[0.06] text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100"
      : "border-brand-border/40 bg-brand-subtle/30 text-foreground dark:bg-brand-subtle/20";
  return (
    <div
      className={cn(
        "flex gap-3 rounded-xl border px-4 py-3.5 text-sm shadow-sm",
        styles,
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          tone === "warning" ? "text-amber-600 dark:text-amber-400" : "text-brand-strong",
        )}
        aria-hidden
      />
      <div className="min-w-0 flex flex-col gap-1 leading-relaxed">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="text-muted-foreground [&_strong]:text-foreground">{children}</div>
      </div>
    </div>
  );
}

function FeatureItem({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-col gap-1 rounded-xl border border-border/60 bg-card/70 px-4 py-3.5 shadow-sm transition-colors hover:border-border hover:bg-card">
      <span className="text-sm font-semibold text-foreground">{title}</span>
      <span className="text-xs leading-relaxed text-muted-foreground">
        {children}
      </span>
    </li>
  );
}

function EndpointRow({
  method,
  path,
  status,
  note,
}: {
  method: "POST" | "GET" | "DELETE";
  path: string;
  status: "supported" | "planned";
  note?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-card/70 px-4 py-3 shadow-sm transition-colors hover:bg-card">
      <div className="flex min-w-0 items-center gap-3">
        <span className="rounded-md bg-brand-subtle px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-brand-strong">
          {method}
        </span>
        <code className="truncate font-mono text-xs text-foreground">{path}</code>
        {note ? (
          <span className="hidden truncate text-xs text-zinc-500 sm:inline dark:text-zinc-400">
            {note}
          </span>
        ) : null}
      </div>
      <Badge variant={status === "supported" ? "secondary" : "outline"}>
        {status === "supported" ? "Available" : "Not yet"}
      </Badge>
    </div>
  );
}

function PriceRow({
  model,
  input,
  output,
  cached,
}: {
  model: string;
  input: string;
  output: string;
  cached?: string;
}) {
  return (
    <tr className="border-t border-zinc-200 dark:border-zinc-800">
      <td className="py-2 pr-4 font-mono text-xs text-black dark:text-zinc-50">
        {model}
      </td>
      <td className="py-2 pr-4 text-xs text-zinc-700 tabular-nums dark:text-zinc-300">
        {input}
      </td>
      <td className="py-2 pr-4 text-xs text-zinc-700 tabular-nums dark:text-zinc-300">
        {output}
      </td>
      <td className="py-2 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
        {cached ?? "—"}
      </td>
    </tr>
  );
}

// --- Page ------------------------------------------------------------------

const LEGACY_PAGE_HASH: Record<string, string> = {
  providers: "openai",
};

export function DocsView() {
  // Active page is driven by the URL hash so deep-links, the browser back
  // button, sidebar clicks, and in-content cross-links all share one path.
  const [active, setActive] = useState<string>(DEFAULT_PAGE);

  useEffect(() => {
    const sync = () => {
      const raw = window.location.hash.slice(1);
      const id = LEGACY_PAGE_HASH[raw] ?? raw;
      if (LEGACY_PAGE_HASH[raw] && PAGE_IDS.has(id)) {
        window.history.replaceState(null, "", `#${id}`);
      }
      if (PAGE_IDS.has(id)) {
        setActive(id);
      } else if (!window.location.hash) {
        setActive(DEFAULT_PAGE);
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  // Reset scroll after the new topic has rendered — hashchange alone is too early
  // and fights the browser's native fragment scroll + scroll anchoring.
  useLayoutEffect(() => {
    document.querySelector<HTMLElement>("[data-docs-main]")?.scrollTo({
      top: 0,
      left: 0,
    });
  }, [active]);

  return (
    <ActivePageContext.Provider value={active}>
      <DocsProgress />
      <div className="mx-auto flex h-full min-h-0 w-full max-w-[1400px] flex-1 gap-8 px-5 py-6 sm:px-8 lg:gap-10 lg:py-8">
        {/* ── Left navigation (fixed; scrolls independently when tall) ── */}
        <aside className="docs-scroll hidden min-h-0 w-64 shrink-0 overflow-y-auto overscroll-y-contain pb-4 pr-1 lg:block xl:w-72">
          <DocsNav active={active} />
        </aside>

        {/* ── Single-topic content (only scrollable column) ── */}
        <main
          data-docs-main
          onClick={handleDocsPageLinkClick}
          className="docs-scroll flex min-h-0 w-full min-w-0 max-w-3xl flex-1 flex-col gap-8 overflow-y-auto overscroll-y-contain pb-8"
        >
          <DocsPageChrome active={active} />
          <DocsMobileNav active={active} />

          {active === DEFAULT_PAGE ? <DocsQuickstartHero /> : null}

      {/* ------------------------------------------------------------------ */}
      <Section
        id="quickstart"
        title="Quickstart"
        description="Three commands and ten lines of code to your first call."
      >
        <ol className="ml-5 list-decimal text-sm text-zinc-700 marker:text-zinc-400 dark:text-zinc-300">
          <li>
            Save your OpenAI{" "}
            <code className="font-mono">sk-&hellip;</code> and/or Anthropic{" "}
            <code className="font-mono">sk-ant-&hellip;</code> key under{" "}
            <Link
              href="/dashboard/provider-keys"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              Provider Keys
            </Link>
            {" "}(admins only).
          </li>
          <li>
            Create a gateway API key under{" "}
            <Link
              href="/dashboard/api-keys"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              API Keys
            </Link>
            {" "}(admins only). Copy the <code className="font-mono">ag_live_&hellip;</code>{" "}
            value &mdash; it&apos;s shown once.
          </li>
        </ol>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="setup"
        title="Setup"
        description="Three one-time steps before your first request."
      >
        <div className="flex flex-col gap-6">
          <Step n={1} title="Confirm your organization">
            You&apos;re already signed in. Make sure the right organization is
            selected in the sidebar &mdash; provider keys, gateway keys, and
            request logs are all scoped to an organization, never an
            individual user.
          </Step>

          <Step n={2} title="Add a provider key">
            Go to{" "}
            <Link
              href="/dashboard/provider-keys"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              Provider Keys
            </Link>
            , click <span className="font-medium">Add key</span>, and paste
            your OpenAI <code className="font-mono">sk-&hellip;</code> or
            Anthropic <code className="font-mono">sk-ant-&hellip;</code> key.
            The raw key is AES-256-GCM encrypted before storage; only a
            preview like <code className="font-mono">sk-&hellip;AB12</code>{" "}
            is visible afterwards. Each organization can store one key per
            provider &mdash; saving a new one for the same provider replaces
            the old. Store both to route across providers from a single
            gateway key.
          </Step>

          <Step n={3} title="Generate a gateway API key">
            Go to{" "}
            <Link
              href="/dashboard/api-keys"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              API Keys
            </Link>
            , click <span className="font-medium">Create key</span>, and give
            it a name (for example{" "}
            <code className="font-mono">production</code>). Copy the{" "}
            <code className="font-mono">ag_live_&hellip;</code> value from
            the reveal panel &mdash; it&apos;s the only time it&apos;s shown.
            We store a SHA-256 hash, not the key itself; if you lose it,
            revoke it and issue a new one.
          </Step>
        </div>
        <Callout tone="info" title="Why two keys?">
          Your OpenAI key lives once in the dashboard, encrypted. Apps and
          environments authenticate with disposable{" "}
          <code className="font-mono">ag_live_&hellip;</code> keys you can
          revoke individually &mdash; no need to rotate the underlying OpenAI
          credentials when a deploy target changes.
        </Callout>
        <Callout tone="info" title="Admin setup required">
          Connecting provider keys and creating gateway API keys requires the{" "}
          <strong>Admin</strong> role. Members can use the playground, view logs,
          and call the API with keys an admin has already created. See{" "}
          <a href="#roles-and-access" className="font-medium underline underline-offset-2">
            Roles &amp; access
          </a>
          .
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="install"
        title="Install the SDK"
        description="Axion speaks the OpenAI API natively. Any official OpenAI SDK works as-is."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Use the official OpenAI package for your language. Python and Node.js
          install commands are in the Usage example above.
        </p>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="configure"
        title="Configure your client"
        description="Two lines change in your existing OpenAI setup: baseURL and apiKey."
      >
        <CodeBlock language="python" code={CONFIG_PY} />
        <Callout tone="info">
          Store the gateway key in your environment as{" "}
          <code className="font-mono">AI_GATE_API_KEY</code> and never ship it
          to a browser bundle &mdash; treat it the same as a raw OpenAI key.
          Replace <code className="font-mono">localhost:5000</code> with your
          deployed Axion URL in staging and production.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="first-chat"
        title="Your first chat completion"
        description="A non-streaming request returns the same response shape as calling OpenAI directly — message content, finish_reason, and usage. The gateway also injects cost_usd into the usage object on every successful response."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          The response shape is identical to calling OpenAI directly &mdash;
          message content, <code className="font-mono">finish_reason</code>, and{" "}
          <code className="font-mono">usage</code> are all present. The gateway
          additionally injects <code className="font-mono">cost_usd</code> into the{" "}
          <code className="font-mono">usage</code> object so you can read the per-request
          cost directly from the API response without querying request logs.
        </p>
        <CodeBlock language="typescript" code={COST_USD_TS} />
        <Callout tone="info">
          Axion proxies{" "}
          <code className="font-mono">POST /v1/chat/completions</code> (OpenAI
          + Anthropic) and{" "}
          <code className="font-mono">POST /v1/responses</code> (OpenAI only
          &mdash; see{" "}
          <a
            href="#responses"
            className="font-medium underline underline-offset-2"
          >
            Responses API
          </a>
          ). Other OpenAI endpoints (embeddings, audio, images, batch) return
          501 until those routes ship. See{" "}
          <a
            href="#endpoints"
            className="font-medium underline underline-offset-2"
          >
            Endpoints
          </a>
          .
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="streaming"
        title="Streaming responses"
        description="Set stream: true and iterate. OpenAI routes passthrough upstream SSE bytes verbatim; Anthropic routes translate each event into OpenAI-shaped SSE before writing — your async iterator always sees the OpenAI chunk shape."
      >
        <Callout tone="info" title="Token usage is captured automatically">
          Axion sets{" "}
          <code className="font-mono">stream_options.include_usage: true</code>{" "}
          for you when it isn&apos;t already set, then reads the final SSE
          chunk to log token counts. You don&apos;t have to set the flag, and
          your <code className="font-mono">for await</code> loop sees the
          same chunk shape it always has.
        </Callout>
        <Callout tone="info" title="Cost in streaming responses — gateway_metadata event">
          After the stream ends, the gateway emits a custom{" "}
          <code className="font-mono">gateway_metadata</code> SSE event carrying{" "}
          <code className="font-mono">cost_usd</code> and the final token counts:
          <CodeBlock language="text" code={GATEWAY_METADATA_SSE} />
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
            <li>
              <strong>Anthropic (translate mode):</strong> injected immediately{" "}
              <em>before</em> <code className="font-mono">data: [DONE]</code> —
              visible to all compliant SSE parsers.
            </li>
            <li>
              <strong>OpenAI (passthrough mode):</strong> injected{" "}
              <em>after</em> <code className="font-mono">data: [DONE]</code>.
              Standard OpenAI SDKs stop consuming the stream at{" "}
              <code className="font-mono">[DONE]</code> and will not see this
              event. Custom clients that read past the sentinel will. For
              non-streaming requests, <code className="font-mono">cost_usd</code>{" "}
              is always present in the response (see above).
            </li>
          </ul>
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="dashboard-overview"
        title="Dashboard & analytics"
        description="Your home page shows spend, reliability, and performance at a glance — filterable by date range, provider, model, and the metadata tags you attach to requests."
      >
        <h3 className="text-sm font-semibold text-foreground">
          What you can see
        </h3>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Summary KPIs">
            Total cost, request count, error rate, average latency (with p95/p99),
            total tokens, and cache hit rate for the selected period.
          </FeatureItem>
          <FeatureItem title="Cost charts">
            Spend over time, breakdown by provider/model/env/feature, and spend
            insights highlighting trends.
          </FeatureItem>
          <FeatureItem title="Reliability">
            Requests over time, failure charts, rate-limit events by provider,
            and a rate-limit headroom panel showing how close you are to provider
            limits.
          </FeatureItem>
          <FeatureItem title="Performance">
            Latency trends over the selected window.
          </FeatureItem>
          <FeatureItem title="Budget widget">
            When Cost Governance is enabled, a summary of monthly spend vs limit
            appears at the top with a link to configure budgets (admins only).
          </FeatureItem>
        </ul>
        <h3 className="mt-2 text-sm font-semibold text-foreground">
          Filters
        </h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Choose a date range (24 hours, 7, 30, or 90 days) and optionally narrow
          by provider, model, or metadata tags such as{" "}
          <code className="font-mono">env</code> and{" "}
          <code className="font-mono">feature</code>. Tag your API calls with{" "}
          <a href="#metadata" className="font-medium underline underline-offset-2">
            metadata
          </a>{" "}
          to make these filters useful.
        </p>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="playground"
        title="Playground"
        description="Test models interactively without writing code — streaming chat, tools, vision, and gateway settings in one place."
      >
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Chat">
            Multi-turn conversations with streaming or non-streaming responses.
            Stop generation mid-stream or clear the conversation.
          </FeatureItem>
          <FeatureItem title="Model selection">
            Pick any model from connected providers, or use{" "}
            <strong>Auto (Intelligent Routing)</strong> — resolved by your
            org&apos;s Feature Routing Policies (set a <code className="font-mono">feature</code>{" "}
            metadata tag to select one).
          </FeatureItem>
          <FeatureItem title="Capabilities">
            Attach images (URL or upload), define tools, choose structured output
            modes, and switch between Chat Completions and the OpenAI Responses
            API.
          </FeatureItem>
          <FeatureItem title="Settings panel">
            Configure retries, timeouts, fallback targets, metadata tags, and
            Anthropic-specific options like extended thinking.
          </FeatureItem>
          <FeatureItem title="Inspect & code">
            View raw request/response bodies and gateway headers (routing, cost,
            rate limits). Copy ready-to-use client code snippets.
          </FeatureItem>
          <FeatureItem title="Prompt templates">
            Save and reload named setting snapshots for repeated testing.
          </FeatureItem>
        </ul>
        <Callout tone="info">
          Playground calls go through the same gateway as production API keys,
          so guardrails, budgets, and logging all apply.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="compare-models"
        title="Compare models"
        description="Run the same prompt against up to six models side by side and compare quality, latency, and cost."
      >
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Per-column metrics">
            Usage, latency, time-to-first-token, cost, and tool calls for each
            model.
          </FeatureItem>
          <FeatureItem title="Shared settings">
            The same settings panel as the Playground applies to all columns
            (metadata, reliability options, etc.).
          </FeatureItem>
          <FeatureItem title="Inspect & export">
            Inspect request/response per column and copy or export comparison
            results.
          </FeatureItem>
        </ul>
        <Callout tone="info">
          Compare mode uses Chat Completions only so you can evaluate OpenAI and
          Anthropic models in one view.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="request-logs-ui"
        title="Browsing request logs"
        description="Every proxied API call writes a log row you can browse, filter, and inspect in the dashboard."
      >
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Browse & paginate">
            25, 50, or 100 rows per page. Sort by time, tokens, cost, or latency.
          </FeatureItem>
          <FeatureItem title="Filters">
            Provider, status (ok/error), model substring, and metadata{" "}
            <code className="font-mono">env</code> /{" "}
            <code className="font-mono">feature</code> /{" "}
            <code className="font-mono">customer_user_id</code>. Filter state
            syncs to the URL so you can bookmark a view.
          </FeatureItem>
          <FeatureItem title="Detail sheet">
            Click a row to see full metadata, error info, rate-limit snapshot,
            retry events, and routing decision (for{" "}
            <code className="font-mono">auto</code> requests).
          </FeatureItem>
          <FeatureItem title="Payload tab">
            When{" "}
            <a href="#payload-logging" className="font-medium underline underline-offset-2">
              payload logging
            </a>{" "}
            is enabled, view full request and response bodies in the detail
            sheet.
          </FeatureItem>
        </ul>
        <Callout tone="info">
          Column definitions live in{" "}
          <a href="#log-fields" className="font-medium underline underline-offset-2">
            Request log fields
          </a>
          .
        </Callout>
        <Callout tone="warning" title="Guardrail blocks are not here">
          Requests blocked by{" "}
          <a href="#guardrails" className="font-medium underline underline-offset-2">
            guardrails
          </a>{" "}
          before reaching a provider do not create request log rows. Review
          those under Guardrails &rarr; Recent violations.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="roles-and-access"
        title="Roles & access"
        description="Two organization roles control who can configure the gateway and who can use it."
      >
        <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-2 font-medium">Feature</th>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 font-medium">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {[
                ["Dashboard analytics", "Yes", "Yes"],
                ["Playground & Compare", "Yes", "Yes"],
                ["Request logs", "Yes", "Yes"],
                ["Documentation", "Yes", "Yes"],
                ["Account settings", "Yes", "Yes"],
                ["Provider keys", "—", "Yes"],
                ["API keys", "—", "Yes"],
                ["Intelligent routing", "—", "Yes"],
                ["Guardrails", "—", "Yes"],
                ["Cost governance", "—", "Yes"],
                ["Team management", "—", "Yes"],
                ["Organization settings", "—", "Yes"],
              ].map(([feature, member, admin]) => (
                <tr key={feature}>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    {feature}
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    {member}
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    {admin}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Callout tone="info">
          The person who creates an organization becomes its first admin. Admins
          can invite others as Admin or Member from{" "}
          <Link
            href="/dashboard/team"
            className="font-medium underline underline-offset-2"
          >
            Team
          </Link>
          .
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="team"
        title="Team management"
        description="Admins invite colleagues, assign roles, and manage membership."
      >
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Invite by email">
            Send an invitation as Admin or Member. Pending invites appear until
            accepted or revoked.
          </FeatureItem>
          <FeatureItem title="Change roles">
            Promote a member to admin or demote an admin to member.
          </FeatureItem>
          <FeatureItem title="Remove members">
            Remove someone from the organization. You cannot remove or demote
            the last remaining admin.
          </FeatureItem>
        </ul>
        <Callout tone="info">
          New users accept invites at the sign-up/sign-in flow and land in your
          organization&apos;s dashboard.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="account"
        title="Account settings"
        description="Manage your personal profile, email addresses, and password."
      >
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Profile">
            Update your name, username, and profile image.
          </FeatureItem>
          <FeatureItem title="Email">
            View linked email addresses; remove non-primary addresses.
          </FeatureItem>
          <FeatureItem title="Password">
            Change your password, or set one if you signed up with a social
            provider only.
          </FeatureItem>
          <FeatureItem title="Delete account">
            Permanently delete your account with typed confirmation.
          </FeatureItem>
        </ul>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="openai"
        title="OpenAI"
        description="Model names matching gpt-*, o-series, and chatgpt-* patterns route to OpenAI automatically. Your OpenAI SDK call passes through unchanged — same request shape, response shape, and streaming format."
      >
        <Callout tone="info">
          Use the same client and gateway key as every other route — pick an OpenAI
          model by name. For Claude routes and translation behavior, see{" "}
          <a href="#anthropic" className="font-medium underline underline-offset-2">
            Anthropic
          </a>
          .
        </Callout>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Route to OpenAI
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Model names matching <code className="font-mono">gpt-*</code>,{" "}
            <code className="font-mono">o&lt;digit&gt;</code>,{" "}
            <code className="font-mono">chatgpt-*</code>, or the legacy{" "}
            <code className="font-mono">davinci-*</code> /{" "}
            <code className="font-mono">babbage-*</code> patterns are routed
            to OpenAI automatically &mdash; no SDK changes. To force the
            route for a custom or ambiguous name, prefix it with{" "}
            <code className="font-mono">openai/</code>; the prefix is
            stripped before the request reaches the upstream.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Forward organization &amp; project headers
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If you scope your OpenAI usage by org/project, set the headers
            on the SDK request &mdash; Axion forwards them to OpenAI
            unchanged.
          </p>
          <CodeBlock language="typescript" code={OPENAI_HEADERS_TS} />
          <Callout tone="info">
            Only{" "}
            <code className="font-mono">OpenAI-Organization</code>,{" "}
            <code className="font-mono">OpenAI-Project</code>, and{" "}
            <code className="font-mono">OpenAI-Beta</code> are forwarded.
            Arbitrary <code className="font-mono">X-*</code> headers are not
            &mdash; use the{" "}
            <a href="#metadata" className="font-medium underline underline-offset-2">
              metadata field
            </a>{" "}
            on the request body for custom tagging.
          </Callout>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Reasoning models &amp; prompt caching
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Reasoning models (o-series and GPT-5 reasoning) and prompt cache
            hits are both surfaced as separate token counts on the request
            log.
          </p>
          <CodeBlock language="typescript" code={REASONING_TS} />
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FeatureItem title="Reasoning tokens">
              Logged as <code className="font-mono">reasoning_tokens</code>.
              Already included in <code className="font-mono">completion_tokens</code>{" "}
              and billed at the output rate &mdash; this column lets you audit
              how much spend is invisible &ldquo;thinking&rdquo;.
            </FeatureItem>
            <FeatureItem title="Prompt cache hits">
              OpenAI caches prompts ≥ 1024 tokens automatically. Cached input
              is logged as <code className="font-mono">cached_input_tokens</code>{" "}
              and billed at the cached rate (about 50% of the standard input
              price for most models).
            </FeatureItem>
          </ul>
          <Callout tone="info" title="Long reasoning calls">
            The proxy allows up to <span className="font-medium">5 minutes</span>{" "}
            per request by default (raise it to 10 via{" "}
            <a href="#reliability" className="font-medium underline underline-offset-2">
              timeout.totalMs
            </a>
            ). If you use <code className="font-mono">o1-pro</code> or other
            slow reasoning configs, bump the SDK&apos;s request{" "}
            <code className="font-mono">timeout</code> to match.
          </Callout>
        </div>

        <Callout tone="info" title="Supported models &amp; pricing">
          Per-model rates, the cost formula, and worked examples live in one
          place:{" "}
          <a href="#cost-calculation" className="font-medium underline underline-offset-2">
            Cost calculation
          </a>
          . Any chat model OpenAI accepts is proxied; models not in the
          pricing table are accepted but log{" "}
          <code className="font-mono">cost_usd = NULL</code>.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="anthropic"
        title="Anthropic"
        description="Claude models route to Anthropic automatically. The gateway translates your OpenAI-shaped request, response, and streaming SSE into the Anthropic Messages API — your client code stays the OpenAI SDK."
      >
        <Callout tone="info">
          OpenAI routes pass through unchanged; Claude routes are translated on
          the fly. For passthrough OpenAI behavior, see{" "}
          <a href="#openai" className="font-medium underline underline-offset-2">
            OpenAI
          </a>
          .
        </Callout>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Route to Anthropic
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            A model name starting with <code className="font-mono">claude-</code>{" "}
            auto-routes to Anthropic and is translated to the Messages API.
            Your client code stays the OpenAI SDK.
          </p>

          <h4 className="mt-2 text-sm font-semibold text-foreground">
            Force the route with a namespaced model id
          </h4>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Prefix the model with <code className="font-mono">anthropic/</code>{" "}
            to bypass auto-routing when a custom or ambiguous model name
            doesn&apos;t match the routing regex. The prefix is stripped
            before the request reaches the upstream.
          </p>
          <CodeBlock language="typescript" code={ROUTING_NAMESPACED_TS} />

          <h4 className="mt-2 text-sm font-semibold text-foreground">
            Pass provider-specific fields via{" "}
            <code className="font-mono">provider_options</code>
          </h4>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The <code className="font-mono">provider_options</code> envelope
            serves two purposes: its sole top-level key forces the routing
            target, and its value carries provider-specific request fields
            that don&apos;t exist in the OpenAI shape. Only an allowlist of
            fields is forwarded &mdash; anything that would clobber a
            translated field (<code className="font-mono">model</code>,{" "}
            <code className="font-mono">messages</code>,{" "}
            <code className="font-mono">system</code>,{" "}
            <code className="font-mono">tools</code>,{" "}
            <code className="font-mono">max_tokens</code>) is dropped. This
            field is gateway-only and not in the OpenAI SDK types.
          </p>
          <CodeBlock language="typescript" code={ROUTING_OPTIONS_TS} />
          <Callout tone="info" title="Store an Anthropic key first">
            Calls to a <code className="font-mono">claude-*</code> model
            require an Anthropic key stored under{" "}
            <Link
              href="/dashboard/provider-keys"
              className="font-medium underline underline-offset-2"
            >
              Provider Keys
            </Link>
            . Without one the gateway returns{" "}
            <code className="font-mono">400 missing_provider_key</code>.
            Each organization can store one key per provider.
          </Callout>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Translation caveats
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            OpenAI-shaped requests are translated into the Anthropic Messages
            API. A handful of fields behave differently on Claude routes:
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FeatureItem title="Anthropic passthrough fields">
              <code className="font-mono">thinking</code>,{" "}
              <code className="font-mono">top_k</code>,{" "}
              <code className="font-mono">metadata</code>,{" "}
              <code className="font-mono">service_tier</code>,{" "}
              <code className="font-mono">container</code>,{" "}
              <code className="font-mono">inference_geo</code>,{" "}
              <code className="font-mono">output_config</code>,{" "}
              <code className="font-mono">cache_control</code>.
            </FeatureItem>
            <FeatureItem title="OpenAI-only fields when routing to Anthropic">
              Silently dropped:{" "}
              <code className="font-mono">seed</code>,{" "}
              <code className="font-mono">logprobs</code>,{" "}
              <code className="font-mono">n</code>,{" "}
              <code className="font-mono">parallel_tool_calls</code>,{" "}
              <code className="font-mono">frequency_penalty</code>,{" "}
              <code className="font-mono">presence_penalty</code>,{" "}
              <code className="font-mono">logit_bias</code>. Anthropic
              doesn&apos;t support them and the translator doesn&apos;t emulate.
            </FeatureItem>
            <FeatureItem title="Temperature is clamped">
              OpenAI accepts <code className="font-mono">[0, 2]</code>;
              Anthropic accepts <code className="font-mono">[0, 1]</code>. The
              gateway clamps to <code className="font-mono">[0, 1]</code> for
              Claude routes so you don&apos;t get an opaque upstream 400.
            </FeatureItem>
            <FeatureItem title="JSON mode is best-effort"><code className="font-mono">response_format: &#123; type: &quot;json_object&quot; &#125;</code> has no native
              Anthropic equivalent. The gateway appends &ldquo;Respond with
              valid JSON only&rdquo; to the system prompt. Use Anthropic&apos;s
              native tool-use JSON for guarantees.
            </FeatureItem>
            <FeatureItem title="Stop reason mapping">
              Anthropic <code className="font-mono">end_turn</code>,{" "}
              <code className="font-mono">stop_sequence</code> &rarr;{" "}
              <code className="font-mono">stop</code>;{" "}
              <code className="font-mono">max_tokens</code> &rarr;{" "}
              <code className="font-mono">length</code>;{" "}
              <code className="font-mono">tool_use</code> &rarr;{" "}
              <code className="font-mono">tool_calls</code>;{" "}
              <code className="font-mono">refusal</code> &rarr;{" "}
              <code className="font-mono">content_filter</code>.
            </FeatureItem>
            <FeatureItem title="max_tokens defaults to 4096">
              Anthropic requires <code className="font-mono">max_tokens</code>;
              OpenAI doesn&apos;t. If you omit it, the gateway sends 4096 so
              requests don&apos;t fail upstream.
            </FeatureItem>
            <FeatureItem title="Prompt caching activation differs">
              OpenAI caches prompts ≥ 1024 tokens automatically. Anthropic
              requires explicit <code className="font-mono">cache_control</code>{" "}
              markers on individual message blocks &mdash; the OpenAI-shape
              translator doesn&apos;t add them. To use Anthropic caching today,
              send native Anthropic messages via{" "}
              <code className="font-mono">provider_options.anthropic</code>{" "}
              with the cache markers in place.
            </FeatureItem>
          </ul>
        </div>

        <Callout tone="info" title="Supported models &amp; pricing">
          Per-model rates, the cost formula, and worked examples live in one
          place:{" "}
          <a href="#cost-calculation" className="font-medium underline underline-offset-2">
            Cost calculation
          </a>
          . Any Claude model is accepted; models not in the pricing table
          are accepted but log{" "}
          <code className="font-mono">cost_usd = NULL</code>.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="reliability"
        title="Reliability: retry, fallback & timeout"
        description="Three gateway-only request fields harden a call against transient upstream failures. retry tunes how aggressively a single provider is retried; fallback transparently fails over to other providers; timeout bounds how long the gateway waits — per attempt and for the whole request. All three are stripped from the body before it reaches any upstream — providers never see them."
      >
        <Callout tone="info" title="Gateway-only fields">
          <code className="font-mono">retry</code>,{" "}
          <code className="font-mono">fallback</code>,{" "}
          <code className="font-mono">timeout</code>, and{" "}
          <code className="font-mono">provider_options</code> are Axion
          extensions &mdash; not part of the OpenAI SDK types. Add them to
          your request body as shown; TypeScript projects may need a type
          assertion.
        </Callout>
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Retry a single provider
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every call already retries transient upstream failures &mdash; 429
            and 5xx (except <code className="font-mono">501</code>) &mdash; with
            jittered exponential backoff that honors{" "}
            <code className="font-mono">Retry-After</code>. Set{" "}
            <code className="font-mono">retry.maxAttempts</code> to change the
            ceiling. Values are clamped to{" "}
            <code className="font-mono">1&ndash;5</code>; anything outside that
            (or omitted)             falls back to the default of{" "}
            <code className="font-mono">3</code>.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="mt-2 text-sm font-semibold text-foreground">
            Fail over to another provider
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Set <code className="font-mono">fallback.enabled: true</code> and
            list ordered <code className="font-mono">targets</code>. When the
            primary exhausts its retries on a transient failure, the gateway
            replays the same request against each target in turn and returns the
            first success &mdash; all before a single byte reaches your client,
            so a failover is invisible to your code. Store a{" "}
            <Link
              href="/dashboard/provider-keys"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              provider key
            </Link>{" "}
            for every provider you target.
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FeatureItem title="When it fails over">
              On <code className="font-mono">429</code>,{" "}
              <code className="font-mono">5xx</code> (except{" "}
              <code className="font-mono">501</code>), or a network error after
              the primary&apos;s per-provider retries are exhausted &mdash; the
              same transient class <code className="font-mono">retry</code>{" "}
              already covers.
            </FeatureItem>
            <FeatureItem title="When it does NOT">
              Permanent client errors are terminal:{" "}
              <code className="font-mono">400</code>,{" "}
              <code className="font-mono">401</code>,{" "}
              <code className="font-mono">403</code>,{" "}
              <code className="font-mono">404</code> &hellip; A bad or revoked
              key won&apos;t be fixed by another provider, so the gateway
              surfaces it immediately rather than masking a broken
              configuration.
            </FeatureItem>
            <FeatureItem title="Pre-first-byte only">
              Failover happens only before the response starts. Once a stream
              has begun, a mid-stream error is terminal &mdash; the gateway
              can&apos;t un-send bytes already delivered. Non-streaming calls can
              fail over right up to the response.
            </FeatureItem>
            <FeatureItem title="Up to 5 targets">
              <code className="font-mono">targets</code> is capped at{" "}
              <span className="font-medium">5</span>; extra entries are dropped
              (a server warning is logged). Malformed entries missing{" "}
              <code className="font-mono">provider</code> or{" "}
              <code className="font-mono">model</code> are skipped.
            </FeatureItem>
            <FeatureItem title="Skipped targets don't abort the chain">
              A target naming an unknown model, an unsupported provider, or a
              provider you haven&apos;t stored a key for is skipped (and logged),
              and the gateway moves to the next target instead of failing the
              request.
            </FeatureItem>
            <FeatureItem title="One log row per attempt">
              Each failed-over or skipped attempt writes its own{" "}
              <code className="font-mono">request_logs</code> row with{" "}
              <code className="font-mono">status: error</code>, zero tokens, and
              an <code className="font-mono">error_message</code> prefixed{" "}
              <code className="font-mono">fallback_failover:</code> /{" "}
              <code className="font-mono">fallback_skipped:</code>. The terminal
              attempt is logged normally &mdash; expect multiple rows for one
              client call when fallback engages.
            </FeatureItem>
          </ul>
          <Callout tone="warning" title="Retries and failover can bill twice">
            If a provider actually processed your request but the response was
            lost in transit (an edge 5xx or a dropped socket), the retry &mdash;
            or the next fallback target &mdash; runs it again, and you&apos;re
            billed for both. This is the standard tradeoff for automatic
            failover; keep it in mind for expensive models and set{" "}
            <code className="font-mono">maxAttempts</code> deliberately.
          </Callout>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="mt-2 text-sm font-semibold text-foreground">
            Bound how long the gateway waits
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The optional <code className="font-mono">timeout</code> field sets
            two independent ceilings.{" "}
            <code className="font-mono">totalMs</code> is the whole-request
            budget &mdash; the primary attempt plus every fallback target plus
            every internal retry must all complete within it.{" "}
            <code className="font-mono">perAttemptMs</code> bounds a single
            provider on its own &mdash; one target, <em>including</em> that
            provider&apos;s own{" "}
            <code className="font-mono">retry.maxAttempts</code> retries and
            their backoff waits &mdash; measured from the start of the attempt
            until its response headers arrive. (That&apos;s a different sense of
            &ldquo;attempt&rdquo; than{" "}
            <code className="font-mono">retry.maxAttempts</code>, which counts
            retries <em>within</em> one provider.) It exists so one slow or
            hanging provider can&apos;t consume the entire budget and starve the
            remaining fallback targets. Both fields are stripped from the body
            before forwarding.
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Field</th>
                  <th className="px-4 py-2 font-medium">Default</th>
                  <th className="px-4 py-2 font-medium">Min</th>
                  <th className="px-4 py-2 font-medium">Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 font-mono">totalMs</td>
                  <td className="px-4 py-2">300s</td>
                  <td className="px-4 py-2">1s</td>
                  <td className="px-4 py-2">600s</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono">perAttemptMs</td>
                  <td className="px-4 py-2">150s*</td>
                  <td className="px-4 py-2">1s</td>
                  <td className="px-4 py-2 font-mono">totalMs</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            * The <code className="font-mono">150s</code> per-attempt default
            applies only when a fallback chain is active (more than one
            attempt). A lone attempt with no fallback keeps the full{" "}
            <code className="font-mono">totalMs</code> unless you set{" "}
            <code className="font-mono">perAttemptMs</code> explicitly &mdash; so
            slow non-streaming reasoning models aren&apos;t cut off early.
            Values outside a field&apos;s range are clamped; invalid or omitted
            values fall back to the default.
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FeatureItem title="Per-attempt covers headers, not the stream">
              The per-attempt timer stops the instant response headers arrive.
              A long streaming body read is then governed only by{" "}
              <code className="font-mono">totalMs</code> &mdash; so a slow
              token stream is never cut off by the per-attempt budget.
            </FeatureItem>
            <FeatureItem title="Timeouts surface as 504">
              When the last remaining attempt exceeds{" "}
              <code className="font-mono">perAttemptMs</code>, or the whole
              request exceeds <code className="font-mono">totalMs</code>, the
              gateway returns <code className="font-mono">504</code>. A
              per-attempt timeout with a later target still to try just fails
              over instead.
            </FeatureItem>
            <FeatureItem title="Always &le; totalMs">
              <code className="font-mono">perAttemptMs</code> is clamped to{" "}
              <code className="font-mono">totalMs</code>; a per-attempt limit
              larger than the whole-request budget is meaningless because the
              global deadline fires first.
            </FeatureItem>
            <FeatureItem title="Works on the Responses API too">
              The same <code className="font-mono">timeout</code> field is
              honored on{" "}
              <code className="font-mono">/v1/responses</code>. That route has
              no fallback chain, so <code className="font-mono">perAttemptMs</code>{" "}
              simply tightens its single attempt.
            </FeatureItem>
          </ul>
          <Callout tone="info" title="One shared deadline">
            All attempts share the single{" "}
            <code className="font-mono">totalMs</code> deadline (default{" "}
            <span className="font-medium">5 minutes</span>). A slow primary
            leaves less time for fallbacks; the gateway will not extend{" "}
            <code className="font-mono">totalMs</code> to fit the whole chain.
            Keep your SDK&apos;s client-side timeout &ge;{" "}
            <code className="font-mono">totalMs</code> so the gateway&apos;s
            response isn&apos;t cut off by your own client first.
          </Callout>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="circuit-breaker"
        title="Circuit Breaker"
        description="The Circuit Breaker improves reliability by preventing the gateway from repeatedly sending requests to providers that are already known to be unhealthy. When a provider experiences server errors, timeouts, or network failures, the gateway temporarily marks it as unhealthy for 5 minutes and automatically routes requests to a fallback provider if one is available."
      >
        {/* Benefits */}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Faster failover during outages">
            Unhealthy providers are skipped immediately — no wasted retry
            budget against a provider that&apos;s already down.
          </FeatureItem>
          <FeatureItem title="Reduced latency">
            Requests skip to a healthy fallback rather than waiting through
            multiple retries on a failing provider.
          </FeatureItem>
          <FeatureItem title="Fewer wasted retry attempts">
            Once a circuit is open, the gateway stops retrying the affected
            provider for 5 minutes.
          </FeatureItem>
          <FeatureItem title="Improved reliability">
            Works alongside fallback providers to keep requests succeeding
            even during provider outages.
          </FeatureItem>
        </ul>

        {/* Step 1 */}
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Step 1 — Retry logic runs first
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every request uses the gateway&apos;s built-in retry system. If a
            provider fails, the gateway automatically retries the request
            before giving up. Only after all retry attempts are exhausted does
            the circuit breaker evaluate the provider&apos;s health.
          </p>
          <CodeBlock language="text" code={CB_RETRY_FLOW} />
        </div>

        {/* Step 2 */}
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Step 2 — Circuit opens
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            A provider is marked unhealthy when a request ultimately fails.
            The type of failure determines whether the circuit opens.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-zinc-200 px-4 py-3 dark:border-zinc-800">
              <p className="mb-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Opens the circuit
              </p>
              <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                <li>5xx server errors (except 501)</li>
                <li>Request timeouts</li>
                <li>Network failures</li>
              </ul>
            </div>
            <div className="rounded-md border border-zinc-200 px-4 py-3 dark:border-zinc-800">
              <p className="mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                Does not open the circuit
              </p>
              <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                <li>Rate limits (429)</li>
                <li>Quota exceeded errors</li>
                <li>Invalid API keys (401)</li>
                <li>Permission errors (403)</li>
                <li>Other client-side 4xx errors</li>
              </ul>
            </div>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            When a qualifying failure occurs, the provider is marked unhealthy
            for <span className="font-medium">5 minutes</span>.
          </p>
        </div>

        {/* Step 3 */}
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Step 3 — Traffic is rerouted
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If a{" "}
            <a href="#reliability" className="font-medium underline underline-offset-2">
              fallback provider
            </a>{" "}
            is configured, unhealthy providers are skipped immediately.
            This avoids unnecessary retries and reduces latency during
            provider outages.
          </p>
          <CodeBlock language="text" code={CB_OPEN_FLOW} />
        </div>

        {/* Step 4 */}
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Step 4 — Automatic recovery
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            After the 5-minute window expires, the gateway allows the provider
            to receive traffic again. A single successful response immediately
            closes the circuit and returns the provider to normal operation.
          </p>
          <CodeBlock language="text" code={CB_RECOVERY_FLOW} />
        </div>

        {/* Single provider behavior */}
        <Callout tone="info" title="Single provider behavior">
          If no fallback provider is configured, the gateway cannot reroute
          requests. Requests are still sent to the unhealthy provider so that
          recovery can be detected as soon as possible. If the provider
          recovers before the 5-minute window expires, the next successful
          request automatically closes the circuit.
        </Callout>

        {/* Shared state */}
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Shared health state
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Circuit breaker state is tracked per provider and shared across
            all requests handled by the same gateway instance. If a later
            request successfully reaches a provider, it becomes healthy again
            for all users on that instance.
          </p>
          <CodeBlock language="text" code={CB_SHARED_FLOW} />
        </div>

        {/* Request logging */}
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Request logging
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Circuit breaker events are fully visible in request logs. When a
            provider is skipped because its circuit is open, the log row shows:
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FeatureItem title="status: error">
              The attempt is recorded as an error even though no upstream call
              was made.
            </FeatureItem>
            <FeatureItem title='error_type: "circuit_open"'>
              Indicates the provider was intentionally skipped because it was
              previously marked unhealthy.
            </FeatureItem>
            <FeatureItem title="latency_ms: 0">
              No upstream latency since the request was skipped before being
              forwarded.
            </FeatureItem>
          </ul>
        </div>

        {/* Reference table */}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            Quick reference
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Topic</th>
                  <th className="px-4 py-2 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {[
                  ["Supported providers", "OpenAI and Anthropic"],
                  ["Supported endpoint", "POST /openai/v1/chat/completions"],
                  ["Circuit duration", "5 minutes"],
                  ["State storage", "In-memory"],
                  ["Shared across users", "Yes (per gateway instance)"],
                  ["Persists across restarts", "No"],
                  ["Fallback required for rerouting", "Yes"],
                  ["Maximum fallback targets", "5 per request"],
                ].map(([topic, detail]) => (
                  <tr key={topic}>
                    <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {topic}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {detail}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Callout tone="info" title="One-line summary">
          The Circuit Breaker remembers when a provider is unhealthy, skips it
          when a fallback is available, automatically recovers when the provider
          becomes healthy again, and helps reduce latency during provider
          outages.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="auto-routing"
        title="Intelligent routing"
        description={
          <>
            Send <code className="font-mono">model: &quot;auto&quot;</code> and
            the gateway resolves it to a concrete provider and model for you
            &mdash; driven by the{" "}
            <span className="font-medium">Feature Routing Policy</span> for your
            request&apos;s <code className="font-mono">metadata.feature</code>,
            configured in the dashboard, not a name you hardcode. The decision is
            recorded on the request log so you can always see why a model was
            picked.
          </>
        }
      >
        <Callout tone="info" title="The dashboard decides how to route">
          Developers only declare <span className="font-medium">what</span> the
          request is, via the <code className="font-mono">feature</code> tag in
          the standard <code className="font-mono">metadata</code> object. The
          dashboard decides <span className="font-medium">how</span> to route it.
          The routing only takes effect when{" "}
          <code className="font-mono">model</code> is{" "}
          <code className="font-mono">&quot;auto&quot;</code>; any other model is
          forwarded unchanged.
        </Callout>

        {/* How a model is chosen */}
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How a model is chosen
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The gateway loads the policy for your{" "}
            <code className="font-mono">metadata.feature</code>. With no feature
            (or no matching policy) it uses the org&apos;s Default Routing Policy;
            with no default policy it falls back to a balanced default.
          </p>
          <CodeBlock language="text" code={AUTO_RESOLUTION_FLOW} />
        </div>

        {/* What a policy contains */}
        <div className="flex flex-col gap-3">
          <h3 className="mt-2 text-sm font-semibold text-foreground">
            What a Feature Routing Policy contains
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            There is exactly one policy per feature, plus one Default Routing
            Policy per org. Manage them in{" "}
            <Link
              href="/dashboard/routing-policies"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              Intelligent routing
            </Link>
            .
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FeatureItem title="Goal">
              Ranks eligible models &mdash; <code className="font-mono">cheapest</code>,{" "}
              <code className="font-mono">fastest</code>,{" "}
              <code className="font-mono">best_quality</code>, or{" "}
              <code className="font-mono">balanced</code>.
            </FeatureItem>
            <FeatureItem title="Required capabilities">
              A hard filter &mdash; a model must support every selected capability
              (reasoning, coding, vision, tool calling) to be eligible.
            </FeatureItem>
            <FeatureItem title="Preferred providers / models">
              A soft preference &mdash; the router narrows to them when at least
              one is eligible, otherwise it falls back to all candidates.
            </FeatureItem>
            <FeatureItem title="Input-token rule">
              Optional &mdash; when the estimated input size matches your
              threshold, pin a specific model (this overrides the goal).
            </FeatureItem>
          </ul>
        </div>

        {/* Worked example */}
        <div className="flex flex-col gap-3">
          <h3 className="mt-2 text-sm font-semibold text-foreground">
            Worked example: a feature policy in action
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The request names a feature; the dashboard policy for that feature
            does the rest.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                With a feature
              </span>
              <CodeBlock language="json" code={AUTO_EX_FEATURE_REQ} />
              <CodeBlock language="text" code={AUTO_EX_FEATURE_POLICY} />
              <CodeBlock language="text" code={AUTO_EX_FEATURE_FLOW} />
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                With no feature
              </span>
              <CodeBlock language="json" code={AUTO_EX_DEFAULT_REQ} />
              <CodeBlock language="text" code={AUTO_EX_DEFAULT_FLOW} />
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                The Default Routing Policy applies, so bare{" "}
                <code className="font-mono">model: &quot;auto&quot;</code> still
                routes the way you configured.
              </p>
            </div>
          </div>
        </div>

        {/* Input-token rule */}
        <div className="flex flex-col gap-3">
          <h3 className="mt-2 text-sm font-semibold text-foreground">
            Routing large inputs to a specific model
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            A policy can carry one input-token rule. When the estimated input
            size matches, the gateway pins that model and skips goal ranking.
          </p>
          <CodeBlock language="text" code={AUTO_EX_TOKEN} />
          <CodeBlock language="text" code={AUTO_EX_TOKEN_FLOW} />
        </div>

        {/* Visibility */}
        <div className="flex flex-col gap-3">
          <h3 className="mt-2 text-sm font-semibold text-foreground">
            Seeing the decision
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every <code className="font-mono">auto</code> request records its
            routing decision on the{" "}
            <Link
              href="/dashboard/request-logs"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              request log
            </Link>{" "}
            row: the requested model (<code className="font-mono">auto</code>),
            the resolved provider and model, the goal that drove it (or{" "}
            <code className="font-mono">input_token</code> when a token rule
            pinned the model), and a human-readable reason. The resolved model is
            also what the response and cost are billed against.
          </p>
          <CodeBlock language="json" code={AUTO_EX_LOG} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            So &ldquo;why did <code className="font-mono">claude-opus-4-8</code>{" "}
            get picked?&rdquo; is always answerable after the fact &mdash; the
            decision is on the row.
          </p>
        </div>

        <Callout tone="warning" title="Configure a provider key first">
          The gateway only routes to providers you&apos;ve stored a{" "}
          <Link
            href="/dashboard/provider-keys"
            className="font-medium underline underline-offset-2"
          >
            provider key
          </Link>{" "}
          for. With keys for multiple providers, <code className="font-mono">auto</code>{" "}
          can pick the best across all of them; with none configured the request
          surfaces the usual missing-key error.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="metadata"
        title="Tag requests with metadata"
        description="Send any OpenAI-style metadata object. We persist three supported keys and surface them on the request log row and dashboard filters."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          The gateway officially supports three metadata keys for storage and
          dashboard filtering:
        </p>
        <ul className="ml-4 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
          <li>
            <code className="font-mono">env</code> &mdash; environment, e.g.{" "}
            <code className="font-mono">production</code> /{" "}
            <code className="font-mono">staging</code> /{" "}
            <code className="font-mono">development</code>.
          </li>
          <li>
            <code className="font-mono">feature</code> &mdash; the product
            feature making the call, e.g.{" "}
            <code className="font-mono">chatbot</code>.
          </li>
          <li>
            <code className="font-mono">customer_user_id</code> &mdash; your
            own application&apos;s user identifier.
          </li>
        </ul>
        <Callout tone="info" title="customer_user_id should be a stable ID — not a name or email">
          Use a stable, unique identifier for one of your users &mdash; a
          database user id, UUID, or an auth provider id (Clerk, Auth0,
          Firebase UID). Avoid names and email addresses: they change and may
          contain PII.
        </Callout>
        <Callout tone="info" title="Send anything — we store only the supported keys">
          You can include any keys you like (e.g.{" "}
          <code className="font-mono">tenant</code>,{" "}
          <code className="font-mono">experiment</code>) and the request is
          never rejected for unsupported metadata. When logging, the gateway
          persists only <code className="font-mono">env</code>,{" "}
          <code className="font-mono">feature</code>, and{" "}
          <code className="font-mono">customer_user_id</code> &mdash; all other
          keys are ignored for storage.
        </Callout>
        <Callout tone="warning" title="Validation rules">
          Up to <span className="font-medium">16 keys</span> accepted per
          request. Keys must be ≤ 64 chars, values ≤ 512 chars (longer values
          are truncated). Non-string primitives are coerced to strings;
          objects, arrays, and <code className="font-mono">null</code> are
          dropped.
        </Callout>
        <Callout tone="info" title="OpenAI vs Anthropic routes">
          On <strong>OpenAI</strong> chat routes, your original{" "}
          <code className="font-mono">metadata</code> object is forwarded to
          OpenAI&apos;s <code className="font-mono">metadata</code> field{" "}
          <em>and</em> the supported keys are stored on the log row. On{" "}
          <strong>Anthropic</strong> routes, the OpenAI-shaped{" "}
          <code className="font-mono">metadata</code> field is stripped before
          translation and the supported keys are stored on the log row only
          &mdash; use{" "}
          <code className="font-mono">provider_options.anthropic.metadata</code>{" "}
          for Anthropic-native tags.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="log-fields"
        title="Request log fields"
        description="Every proxied call writes one row. Logging is fire-and-forget — it's scheduled off the request hot path after your response is flushed, so it never adds latency, and a failed or dropped write never breaks your request."
      >
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="provider · model">
            Provider id (<code className="font-mono">openai</code> /{" "}
            <code className="font-mono">anthropic</code>) and the upstream
            model name (without any namespacing prefix).
          </FeatureItem>
          <FeatureItem title="input_tokens · output_tokens · total_tokens">
            From the upstream <code className="font-mono">usage</code> field,
            including the final SSE chunk for streamed calls.
          </FeatureItem>
          <FeatureItem title="cached_input_tokens">
            Subset of <code className="font-mono">input_tokens</code> on both
            providers. OpenAI: from{" "}
            <code className="font-mono">prompt_tokens_details.cached_tokens</code>.
            Anthropic: the adapter folds{" "}
            <code className="font-mono">cache_read_input_tokens</code> into{" "}
            <code className="font-mono">input_tokens</code> so the same subset
            contract holds for cost calculation.
          </FeatureItem>
          <FeatureItem title="reasoning_tokens">
            For o-series / GPT-5 reasoning. Already included in{" "}
            <code className="font-mono">output_tokens</code>; surfaced
            separately so you can audit hidden &ldquo;thinking&rdquo; spend.
          </FeatureItem>
          <FeatureItem title="cost_usd">
            Computed from the per-1K rates in the gateway pricing table. NULL
            for unknown models or pure failures with zero tokens; can be set
            when an errored call already carried billable usage (e.g. a
            mid-stream disconnect after tokens were counted). See{" "}
            <a href="#cost-calculation" className="font-medium underline underline-offset-2">
              Cost calculation
            </a>{" "}
            for the formula and worked examples.
          </FeatureItem>
          <FeatureItem title="latency_ms">
            Upstream time only &mdash; from just before the provider fetch to
            the response (or stream) finishing.{" "}
            <code className="font-mono">0</code> on pre-upstream failures
            (unknown model, missing key).
          </FeatureItem>
          <FeatureItem title="status · error_message">
            <code className="font-mono">ok</code> or{" "}
            <code className="font-mono">error</code>. Errors capture the
            upstream status + 500-char message, including streaming
            disconnects (<code className="font-mono">client_disconnected</code>)
            and translator errors.
          </FeatureItem>
          <FeatureItem title="provider_status_code">
            The upstream HTTP status of the terminal attempt (e.g.{" "}
            <code className="font-mono">200</code>,{" "}
            <code className="font-mono">429</code>,{" "}
            <code className="font-mono">503</code>). NULL when no HTTP response
            reached the gateway &mdash; a timeout, client disconnect, network
            error, or pre-upstream failure. Lets you count{" "}
            <code className="font-mono">429</code>s and provider{" "}
            <code className="font-mono">5xx</code> directly instead of parsing{" "}
            <code className="font-mono">error_message</code>.
          </FeatureItem>
          <FeatureItem title="error_type">
            Normalized failure class for analytics:{" "}
            <code className="font-mono">rate_limit</code>,{" "}
            <code className="font-mono">quota_exceeded</code>,{" "}
            <code className="font-mono">upstream_error</code>,{" "}
            <code className="font-mono">upstream_client_error</code>,{" "}
            <code className="font-mono">timeout</code>,{" "}
            <code className="font-mono">client_disconnect</code>,{" "}
            <code className="font-mono">network_error</code>,{" "}
            <code className="font-mono">invalid_request</code>,{" "}
            <code className="font-mono">configuration</code>, or{" "}
            <code className="font-mono">circuit_open</code> when a provider was
            skipped because its circuit breaker was open. NULL on success.
            Distinct from the client-facing{" "}
            <a href="#errors" className="font-medium underline underline-offset-2">
              error type
            </a>{" "}
            &mdash; this one slices failures in the logs.
          </FeatureItem>
          <FeatureItem title="rate_limit (JSONB)">
            Normalized snapshot of the provider&apos;s rate-limit headers at the
            response &mdash; requests &amp; tokens limit/remaining/reset (plus
            Anthropic input/output token windows) and{" "}
            <code className="font-mono">retry-after</code>. Reset times are
            normalized to absolute timestamps (OpenAI durations &amp; Anthropic
            RFC 3339 alike). NULL when the provider sent none. Powers headroom
            and throttling views &mdash; expand a row in{" "}
            <Link
              href="/dashboard/request-logs"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              Request logs
            </Link>{" "}
            to see it.
          </FeatureItem>
          <FeatureItem title="provider_request_id">
            Upstream <code className="font-mono">x-request-id</code> (when
            available). Cite this in OpenAI / Anthropic support tickets to
            look up a specific call.
          </FeatureItem>
          <FeatureItem title="metadata (JSONB)">
            The supported keys extracted from your request body &mdash;{" "}
            <code className="font-mono">env</code>,{" "}
            <code className="font-mono">feature</code>, and{" "}
            <code className="font-mono">customer_user_id</code> &mdash; to slice usage in the{" "}
            <Link
              href="/dashboard"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              dashboard
            </Link>{" "}
            analytics views.
          </FeatureItem>
          <FeatureItem title="Routing (auto requests)">
            When <code className="font-mono">model</code> was{" "}
            <code className="font-mono">auto</code>:{" "}
            <code className="font-mono">requested_model</code>, resolved provider
            and model, <code className="font-mono">routing_goal</code>, and{" "}
            <code className="font-mono">routing_reason</code> explaining why that
            model was picked.
          </FeatureItem>
          <FeatureItem title="Budget context">
            When Cost Governance is enabled:{" "}
            <code className="font-mono">budget_limit_usd</code>,{" "}
            <code className="font-mono">budget_usage_percent</code>,{" "}
            <code className="font-mono">budget_policy</code>, and{" "}
            <code className="font-mono">budget_action</code>.
          </FeatureItem>
        </ul>
        <Callout tone="warning" title="Guardrail blocks are excluded">
          Requests blocked by guardrails before a provider is called do{" "}
          <strong>not</strong> create request log rows. Those appear under{" "}
          <Link
            href="/dashboard/guardrails"
            className="font-medium underline underline-offset-2"
          >
            Guardrails
          </Link>{" "}
          &rarr; Recent violations instead.
        </Callout>
        <Callout tone="info" title="Logging never blocks your call">
          The log write (and its payload, if{" "}
          <a href="#payload-logging" className="font-medium underline underline-offset-2">
            payload logging
          </a>{" "}
          is on) is scheduled in the background <em>after</em> your response is
          flushed &mdash; the gateway never holds your call open waiting on the
          database, so logging adds no latency even when the database is slow.
          Because it&apos;s best-effort, a row can be dropped in two cases: under
          extreme database backpressure (the gateway caps concurrent background
          writes and sheds load rather than growing memory without bound), or if
          an in-flight write doesn&apos;t land within the short drain window when
          the server is restarting or being redeployed. A dropped row never
          affects the response your client already received. When{" "}
          <a href="#reliability" className="font-medium underline underline-offset-2">
            fallback
          </a>{" "}
          engages, each per-attempt row is scheduled the same way.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="cost-calculation"
        title="Cost calculation"
        description="The gateway computes cost_usd on every request from per-1K-token rates and the token counts returned by each provider. The cost is returned directly in the API response and stored in the request log — both reflect the same computed value."
      >
        <div className="flex flex-col gap-8">

          {/* Cost in API responses */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-foreground">
              Cost in API responses
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              For non-streaming requests,{" "}
              <code className="font-mono">cost_usd</code> is injected directly
              into the <code className="font-mono">usage</code> object of the
              response. For streaming requests,{" "}
              <code className="font-mono">cost_usd</code> arrives in the custom{" "}
              <code className="font-mono">gateway_metadata</code> SSE event
              emitted after the stream completes (see{" "}
              <a href="#streaming" className="font-medium underline underline-offset-2">
                Streaming responses
              </a>
              ).
            </p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              The value stored in{" "}
              <code className="font-mono">request_logs.cost_usd</code> is always
              the same number returned to the caller — no recalculation happens
              server-side after the fact.{" "}
              <code className="font-mono">cost_usd</code> is{" "}
              <code className="font-mono">null</code> when the model is not in
              the pricing table (see below).
            </p>
          </div>

          {/* Pricing tables */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-foreground">
              Pricing tables
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Rates come from the gateway&apos;s maintained pricing table — the
              source used to compute <code className="font-mono">cost_usd</code>{" "}
              on every request log row. Models not listed are accepted and proxied normally but
              log <code className="font-mono">cost_usd = NULL</code> until their rates are added.
            </p>
            <Tabs defaultValue="openai">
              <TabsList>
                <TabsTrigger value="openai">OpenAI</TabsTrigger>
                <TabsTrigger value="anthropic">Anthropic</TabsTrigger>
              </TabsList>

              {/* ---- OpenAI -------------------------------------------- */}
              <TabsContent value="openai" className="pt-3">
                <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                  <table className="w-full text-left">
                    <thead className="bg-zinc-50 dark:bg-zinc-950">
                      <tr>
                        <th className="py-2 pl-4 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">Model</th>
                        <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">Input / 1K</th>
                        <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">Output / 1K</th>
                        <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">Cached / 1K</th>
                      </tr>
                    </thead>
                    <tbody>
                      <PriceRow model="gpt-5.5" input="$0.005" output="$0.030" cached="$0.0005" />
                      <PriceRow model="gpt-5.5-pro" input="$0.030" output="$0.180" />
                      <PriceRow model="gpt-5.4" input="$0.0025" output="$0.015" cached="$0.00025" />
                      <PriceRow model="gpt-5.4-mini" input="$0.00075" output="$0.0045" cached="$0.000075" />
                      <PriceRow model="gpt-5.4-nano" input="$0.0002" output="$0.00125" cached="$0.00002" />
                      <PriceRow model="gpt-5.4-pro" input="$0.030" output="$0.180" />
                      <PriceRow model="gpt-4.1" input="$0.002" output="$0.008" cached="$0.0005" />
                      <PriceRow model="gpt-4.1-mini" input="$0.0002" output="$0.0008" cached="$0.0001" />
                      <PriceRow model="gpt-4.1-nano" input="$0.00005" output="$0.0002" cached="$0.000025" />
                      <PriceRow model="gpt-4o" input="$0.0025" output="$0.010" cached="$0.00125" />
                      <PriceRow model="gpt-4o-mini" input="$0.00015" output="$0.0006" cached="$0.000075" />
                      <PriceRow model="o1" input="$0.015" output="$0.060" cached="$0.0075" />
                      <PriceRow model="o1-mini" input="$0.00055" output="$0.0022" cached="$0.000275" />
                      <PriceRow model="o1-pro" input="$0.150" output="$0.600" cached="$0.075" />
                      <PriceRow model="o3" input="$0.002" output="$0.008" cached="$0.0005" />
                      <PriceRow model="o3-mini" input="$0.0011" output="$0.0044" cached="$0.00055" />
                      <PriceRow model="o3-pro" input="$0.020" output="$0.080" />
                      <PriceRow model="o4-mini" input="$0.0011" output="$0.0044" cached="$0.000275" />
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                  Legacy <code className="font-mono">gpt-4</code>,{" "}
                  <code className="font-mono">gpt-4-turbo</code>, and{" "}
                  <code className="font-mono">gpt-3.5-turbo</code> are also priced (no
                  prompt-cache discount). &ldquo;Cached / 1K&rdquo; is blank for models that
                  predate prompt caching — the default 50% fallback applies if hits are
                  ever reported. Date-versioned aliases (e.g.{" "}
                  <code className="font-mono">gpt-4o-2024-08-06</code>,{" "}
                  <code className="font-mono">gpt-4.1-2025-04-14</code>,{" "}
                  <code className="font-mono">o3-2025-04-16</code>) are individually priced
                  in the gateway pricing table.
                </p>
              </TabsContent>

              {/* ---- Anthropic ------------------------------------------ */}
              <TabsContent value="anthropic" className="pt-3">
                <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                  <table className="w-full text-left">
                    <thead className="bg-zinc-50 dark:bg-zinc-950">
                      <tr>
                        <th className="py-2 pl-4 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">Model</th>
                        <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">Input / 1K</th>
                        <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">Output / 1K</th>
                        <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">Cache read / 1K</th>
                      </tr>
                    </thead>
                    <tbody>
                      <PriceRow model="claude-opus-4-7" input="$0.015" output="$0.075" cached="$0.0015" />
                      <PriceRow model="claude-opus-4-6" input="$0.015" output="$0.075" cached="$0.0015" />
                      <PriceRow model="claude-opus-4-5" input="$0.015" output="$0.075" cached="$0.0015" />
                      <PriceRow model="claude-sonnet-4-6" input="$0.003" output="$0.015" cached="$0.0003" />
                      <PriceRow model="claude-sonnet-4-5" input="$0.003" output="$0.015" cached="$0.0003" />
                      <PriceRow model="claude-haiku-4-5" input="$0.001" output="$0.005" cached="$0.0001" />
                      <PriceRow model="claude-3-7-sonnet-latest" input="$0.003" output="$0.015" cached="$0.0003" />
                      <PriceRow model="claude-3-7-sonnet-20250219" input="$0.003" output="$0.015" cached="$0.0003" />
                      <PriceRow model="claude-3-5-sonnet-latest" input="$0.003" output="$0.015" cached="$0.0003" />
                      <PriceRow model="claude-3-5-haiku-latest" input="$0.0008" output="$0.004" cached="$0.00008" />
                      <PriceRow model="claude-3-opus-latest" input="$0.015" output="$0.075" cached="$0.0015" />
                      <PriceRow model="claude-3-sonnet-20240229" input="$0.003" output="$0.015" cached="$0.0003" />
                      <PriceRow model="claude-3-haiku-20240307" input="$0.00025" output="$0.00125" cached="$0.00003" />
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                  &ldquo;Cache read / 1K&rdquo; is Anthropic&apos;s{" "}
                  <code className="font-mono">cache_read_input_tokens</code> rate — about
                  10% of the standard input rate. Cache <em>write</em> tokens carry a
                  1.25×–2× premium that the gateway does not yet track (see Known
                  limitations below).
                </p>
              </TabsContent>
            </Tabs>
          </div>

          {/* Token categories */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-foreground">
              Token categories
            </h3>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FeatureItem title="input_tokens">
                All prompt tokens sent to the model, including any that were
                served from the provider&apos;s prompt cache.
              </FeatureItem>
              <FeatureItem title="output_tokens">
                Completion tokens returned by the model. For o-series and GPT-5
                reasoning models, hidden &ldquo;thinking&rdquo; tokens are
                already included here and billed at the standard output rate.
              </FeatureItem>
              <FeatureItem title="cached_input_tokens">
                Subset of <code className="font-mono">input_tokens</code> that
                were served from the provider cache. Billed at a discounted
                rate &mdash; about 50% of the input rate for OpenAI, 10% for
                Anthropic. Zero when no cache hit occurred.
              </FeatureItem>
              <FeatureItem title="reasoning_tokens">
                Subset of <code className="font-mono">output_tokens</code> for
                o-series / GPT-5 extended thinking. Surfaced separately so you
                can audit hidden &ldquo;thinking&rdquo; spend. Billed at the
                standard output rate — there is no separate reasoning premium.
              </FeatureItem>
              <FeatureItem title="cache_creation (Anthropic only)">
                Anthropic&apos;s{" "}
                <code className="font-mono">cache_creation_input_tokens</code>{" "}
                are billed by Anthropic at a 1.25×–2× write premium. The
                gateway does not yet capture these tokens &mdash; see Known
                limitations below.
              </FeatureItem>
            </ul>
          </div>

          {/* Formulas */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-foreground">
              Cost formulas
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Both providers use the same algebraic shape. The only difference
              is the cache discount rate: OpenAI&apos;s cached rate is ~50% of
              the input rate; Anthropic&apos;s cache-read rate is ~10%.
            </p>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  OpenAI
                </p>
                <CodeBlock language="text" code={`cost = ((input_tokens - cached_input_tokens) / 1000) × input_rate
     + (cached_input_tokens / 1000) × cached_rate
     + (output_tokens / 1000) × output_rate

cached_rate = table value  OR  input_rate × 0.50 (default)`} />
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Anthropic
                </p>
                <CodeBlock language="text" code={`cost = ((input_tokens - cached_input_tokens) / 1000) × input_rate
     + (cached_input_tokens / 1000) × cache_read_rate
     + (output_tokens / 1000) × output_rate

cache_read_rate = table value  OR  input_rate × 0.10 (default)

Note: Anthropic reports cache_read_input_tokens separately; the
adapter folds it into input_tokens so both providers share the
same formula and NormalizedUsage shape.`} />
              </div>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              The result is rounded to 6 decimal places before being stored in
              the <code className="font-mono">cost_usd</code> column (type{" "}
              <code className="font-mono">numeric(12,&nbsp;6)</code>).
            </p>
          </div>

          {/* Worked examples */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-foreground">
              Worked examples
            </h3>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  OpenAI gpt-4o with 50% cache hit
                </p>
                <CodeBlock language="text" code={`Model:  gpt-4o
Rates:  input = $0.0025/1K   output = $0.010/1K   cached = $0.00125/1K

input_tokens         = 2,000
cached_input_tokens  = 1,000   (50% served from cache)
output_tokens        =   200

fresh input  = 2,000 − 1,000 = 1,000 tokens

cost = (1,000 / 1,000) × $0.002500
     + (1,000 / 1,000) × $0.001250
     + (  200 / 1,000) × $0.010000
     = $0.002500 + $0.001250 + $0.002000
     = $0.005750`} />
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Anthropic claude-3-5-sonnet with cache read
                </p>
                <CodeBlock language="text" code={`Model:  claude-3-5-sonnet-latest
Rates:  input = $0.003/1K   output = $0.015/1K   cache_read = $0.0003/1K

input_tokens         = 3,000   (includes 500 cache-read tokens folded in)
cached_input_tokens  =   500
output_tokens        =   150

fresh input  = 3,000 − 500 = 2,500 tokens

cost = (2,500 / 1,000) × $0.003000
     + (  500 / 1,000) × $0.000300
     + (  150 / 1,000) × $0.015000
     = $0.007500 + $0.000150 + $0.002250
     = $0.009900`} />
              </div>
            </div>
          </div>

          {/* NULL cost */}
          <Callout tone="info" title="When cost_usd is NULL">
            <ul className="mt-1 list-inside list-disc space-y-1 text-sm">
              <li>
                <strong>Unknown model</strong> &mdash; the model is not in the
                gateway pricing table. Cost tracking is unavailable until rates
                are added for that model.
              </li>
              <li>
                <strong>Pure failure with zero tokens</strong> &mdash; auth
                errors, validation failures, and network errors that complete
                before any tokens are billed produce NULL cost. If a partial
                response was streamed and tokens were already counted before the
                error, <code className="font-mono">cost_usd</code> is set.
              </li>
            </ul>
            <p className="mt-2 text-sm">
              NULL coalesces to{" "}
              <code className="font-mono">$0</code> in analytics aggregates.
              The raw column is NULL so you can filter for &ldquo;requests with
              no trackable cost&rdquo; using{" "}
              <code className="font-mono">cost_usd IS NULL</code>.
            </p>
          </Callout>

          {/* Known limitations */}
          <Callout tone="warning" title="Anthropic cache-creation not tracked">
            Anthropic bills{" "}
            <code className="font-mono">cache_creation_input_tokens</code> at a
            1.25× premium (5-minute TTL) or 2× premium (1-hour TTL) above the
            standard input rate. The gateway does not yet capture these tokens,
            so the <em>first</em> request that warms a cache will show a
            slightly lower <code className="font-mono">cost_usd</code> than
            Anthropic&apos;s invoice. All subsequent requests that{" "}
            <em>read</em> from the cache are tracked correctly via{" "}
            <code className="font-mono">cached_input_tokens</code> and billed
            at the 10% cache-read rate.
          </Callout>

          {/* Pricing sources */}
          <Callout tone="info" title="Pricing sources">
            <ul className="mt-1 list-inside list-disc space-y-1 text-sm">
              <li>
                OpenAI rates:{" "}
                <code className="font-mono">openai.com/api/pricing</code>
              </li>
              <li>
                Anthropic rates:{" "}
                <code className="font-mono">anthropic.com/pricing</code>
              </li>
            </ul>
            <p className="mt-2 text-sm">
              The gateway&apos;s pricing table is updated periodically from
              provider rate cards. Always cross-check against the live provider page
              for billing-critical accuracy; unknown models store{" "}
              <code className="font-mono">cost_usd = NULL</code> until
              their rates are added.
            </p>
          </Callout>

        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="payload-logging"
        title="Request & response payload logging"
        description="Opt in to store the full request and response body alongside the token and cost metrics. Off by default — payloads can hold sensitive data and grow storage quickly."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          By default a request log row captures only metadata &mdash; tokens,
          cost, latency, model. Turn on{" "}
          <span className="font-medium">payload logging</span> and the gateway
          additionally persists the full request body (prompts and messages)
          and the full response body for every call your organization makes.
          An org admin enables it under{" "}
          <Link
            href="/dashboard/settings"
            className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
          >
            Organization settings
          </Link>
          ; the change takes effect within about a minute (the gateway caches
          the flag with a ~60s TTL).
        </p>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Admin opt-in, org-wide">
            Only organization admins can toggle it, and it applies to every
            request made with the organization&apos;s gateway keys. It is{" "}
            <span className="font-medium">disabled by default</span> &mdash;
            nothing is captured until you opt in.
          </FeatureItem>
          <FeatureItem title="Stored separately">
            Payloads live in their own table, keyed 1:1 to the request log row,
            so the hot analytics table stays lean and bodies can be retained or
            purged independently. Deleting a request log removes its payload
            automatically.
          </FeatureItem>
          <FeatureItem title="request_body">
            The original client request, OpenAI-shaped: messages / prompt,
            parameters, and caller metadata. Can be large when vision images
            are base64-inlined.
          </FeatureItem>
          <FeatureItem title="response_body">
            Non-streaming calls store the OpenAI-shaped response JSON. Streaming
            calls store{" "}
            <code className="font-mono">&#123; stream: true, body: &quot;&lt;raw SSE&gt;&quot; &#125;</code>
            , capped at 2&nbsp;MB with{" "}
            <code className="font-mono">truncated: true</code> when the stream
            exceeds the limit. Failed calls store{" "}
            <code className="font-mono">&#123; error: &quot;&lt;message&gt;&quot; &#125;</code>.
          </FeatureItem>
        </ul>
        <Callout tone="warning" title="Payloads may contain sensitive data">
          Request and response bodies can include personal or confidential
          content from your prompts and completions, and they add meaningful
          storage cost. Only enable this if your organization is comfortable
          retaining full prompt and completion content. Turning it back off
          stops new capture; rows already written are kept until deleted.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="request-id"
        title="Read request ids and rate-limit headers"
        description="Axion returns its own correlation id on every response, echoes the provider's request id and rate-limit headers, and records them in your logs."
      >
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          <strong>Gateway id:</strong>{" "}
          <code className="font-mono">x-gateway-request-id</code> (format{" "}
          <code className="font-mono">req_&hellip;</code>) — cite this when
          contacting Axion support; it matches the id stored on your request
          log row. <strong>Provider ids:</strong>{" "}
          <code className="font-mono">x-request-id</code> (OpenAI) /{" "}
          <code className="font-mono">request-id</code> (Anthropic),{" "}
          <code className="font-mono">retry-after</code>, and the full set of
          OpenAI <code className="font-mono">x-ratelimit-*</code> and Anthropic{" "}
          <code className="font-mono">anthropic-ratelimit-*</code> headers
          (limit/remaining/reset for requests and tokens).
        </p>
        <Callout tone="info" title="Also recorded, not just forwarded">
          Axion is rate-limit aware: it doesn&apos;t enforce or replicate
          provider limits &mdash; the provider stays the source of truth &mdash;
          but it captures a normalized snapshot of these headers on every log
          row (<code className="font-mono">rate_limit</code>), records the
          upstream status (<code className="font-mono">provider_status_code</code>),
          and classifies throttling as{" "}
          <code className="font-mono">rate_limit</code> vs{" "}
          <code className="font-mono">quota_exceeded</code> in{" "}
          <code className="font-mono">error_type</code>. So a{" "}
          <code className="font-mono">429</code> retried away mid-call still
          leaves a trail. See{" "}
          <a href="#log-fields" className="font-medium underline underline-offset-2">
            Request log fields
          </a>{" "}
          and expand any row in{" "}
          <Link
            href="/dashboard/request-logs"
            className="font-medium underline underline-offset-2"
          >
            Request logs
          </Link>
          .
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="guardrails"
        title="Guardrails"
        description="Organization-wide safety and privacy controls applied automatically to every request. Configured in the dashboard — no code changes, and nothing to add to your request body. When a guardrail blocks a request, your caller gets a clear error and the request never reaches the provider."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Guardrails are <strong>off by default</strong> and fully opt-in. An admin
          enables them once in the dashboard; from then on they run on every call made
          with your organization&apos;s gateway keys — for both{" "}
          <code className="font-mono">chat/completions</code> and{" "}
          <code className="font-mono">responses</code>. While disabled, requests behave
          exactly as before.
        </p>

        <Callout tone="info" title="When each control runs">
          Safety checks (PII, prompt injection, keywords, custom regex rules, max input
          tokens, content moderation) run <em>before</em> the model is chosen, so a
          blocked request costs nothing.
          Response checks (PII on the assistant output) run on the way back — mask or
          block on non-streaming responses; detect-only on streams.
        </Callout>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          What each setting does
        </h3>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="PII detection">
            Finds personal data in the prompt &mdash; <strong>email, phone, SSN, credit
            card</strong> (validated), and <strong>IP address</strong>. Choose which types
            to scan. Actions: <code className="font-mono">Detect</code> (log only),{" "}
            <code className="font-mono">Mask</code> (redact before sending upstream), or{" "}
            <code className="font-mono">Block</code>. Also scans the model&apos;s response.
          </FeatureItem>
          <FeatureItem title="Prompt injection protection">
            Flags jailbreak / instruction-override attempts such as &ldquo;ignore previous
            instructions&rdquo; or &ldquo;reveal the system prompt&rdquo;. Actions:{" "}
            <code className="font-mono">Warn</code> (log only) or{" "}
            <code className="font-mono">Block</code>.
          </FeatureItem>
          <FeatureItem title="Keyword blocking">
            Match requests against your own list of blocked terms (case-insensitive). Add
            keywords as chips in the dashboard. Actions:{" "}
            <code className="font-mono">Warn</code> or{" "}
            <code className="font-mono">Block</code>.
          </FeatureItem>
          <FeatureItem title="Maximum allowed input tokens">
            Hard limit: reject a request whose estimated input size exceeds your limit &mdash; before
            any provider call, so oversized prompts cost nothing. Set the token limit and
            toggle it on.
          </FeatureItem>
          <FeatureItem title="Content moderation">
            Screens the prompt for unsafe content &mdash; <strong>hate, violence, sexual,
            harassment, self-harm</strong>, and related categories &mdash; using OpenAI&apos;s
            moderation classifier. Pick which categories to enforce and a{" "}
            <strong>sensitivity threshold</strong> (lower is stricter). Actions:{" "}
            <code className="font-mono">Detect</code> (log only) or{" "}
            <code className="font-mono">Block</code>.
          </FeatureItem>
          <FeatureItem title="Custom regex rules">
            Define your own patterns for org-specific tokens &mdash; <strong>Employee IDs,
            internal project names, API keys, customer numbers, proprietary codes</strong>.
            Add a list of rules in the dashboard, each with a label, pattern, optional flags,
            and its own action: <code className="font-mono">Detect</code>,{" "}
            <code className="font-mono">Mask</code> (redact to{" "}
            <code className="font-mono">[REDACTED_LABEL]</code>), or{" "}
            <code className="font-mono">Block</code>. Patterns are validated on save (they
            must compile and pass a safety check) and matched locally &mdash; nothing leaves
            the gateway.
          </FeatureItem>
        </ul>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          The actions, explained
        </h3>
        <ul className="ml-5 list-disc text-sm text-zinc-700 marker:text-zinc-400 dark:text-zinc-300">
          <li>
            <strong>Disabled</strong> &mdash; the control doesn&apos;t run.
          </li>
          <li>
            <strong>Detect / Warn</strong> &mdash; allow the request through unchanged, but
            record a violation so you can review what&apos;s happening before enforcing.
          </li>
          <li>
            <strong>Mask</strong> (PII and custom regex rules) &mdash; redact the matches and
            continue, so the provider never sees the sensitive value.
          </li>
          <li>
            <strong>Block</strong> &mdash; reject the request. Your caller gets an error and
            the provider is never called.
          </li>
        </ul>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          What masking looks like
        </h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          With PII (or a custom regex rule) set to{" "}
          <code className="font-mono">Mask</code>, matches are replaced before the request
          leaves the gateway. A custom rule masks to a placeholder built from its label:
        </p>
        <CodeBlock
          language="text"
          code={`You send:      "Email me at jane@acme.com about ticket EMP-123456"
Provider sees: "Email me at [REDACTED_EMAIL] about ticket [REDACTED_EMPLOYEE_ID]"`}
        />

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          What your callers see when blocked
        </h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          A blocked request returns a standard OpenAI-style error. Safety and policy
          blocks use HTTP <code className="font-mono">403</code>:
        </p>
        <CodeBlock
          language="json"
          code={`{
  "error": {
    "message": "Request blocked by organization guardrail: pii",
    "type": "guardrail_blocked",
    "code": "pii"
  }
}`}
        />
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Usage limit blocks (max input tokens) use HTTP{" "}
          <code className="font-mono">400</code>:
        </p>
        <CodeBlock
          language="json"
          code={`{
  "error": {
    "message": "Request exceeds organization guardrail limit (max_input_tokens): ...",
    "type": "guardrail_limit_exceeded",
    "code": "max_input_tokens"
  }
}`}
        />

        <Callout tone="info" title="Streaming responses">
          On <strong>streamed</strong> responses, output PII checks are{" "}
          <strong>detect-only</strong> &mdash; they log a violation but can&apos;t mask or
          block, because the text has already been sent to your app. Request-side checks
          (PII, injection, keywords, limits) and non-streaming response masking work fully.
        </Callout>
        <Callout tone="info" title="Violations are logged with privacy in mind">
          Every detect / warn / mask / block is recorded under{" "}
          <span className="font-medium">Recent violations</span> on the Guardrails page.
          Reasons are <strong>redacted</strong> &mdash; a PII violation reads like
          &ldquo;2 email, 1 ssn&rdquo;, never the actual values &mdash; so the audit log
          never becomes a place sensitive data leaks.
        </Callout>
        <Callout tone="warning" title="Blocked requests skip request logs">
          When a guardrail <strong>blocks</strong> a request, it never reaches a
          provider and does <strong>not</strong> write a row to Request Logs.
          Review blocks in Recent violations on the Guardrails page.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="hallucination"
        title="Hallucination detection"
        description="Score a sampled share of your responses for how factually grounded they are. An LLM-as-a-Judge runs in the background after each response is returned — it never blocks, changes, regenerates, or delays a response."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">How it works</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When detection is enabled, the gateway samples a configurable
            percentage of <strong>successful</strong> responses. For each sampled
            response, a judge model reviews the prompt and the answer and returns
            a <strong>Confidence Score</strong> (0&ndash;100), a{" "}
            <strong>Risk Level</strong>, and a short explanation. All of this
            happens <em>after</em> your caller already has its response, so there
            is zero added latency.
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Confidence score (0–100)">
            How trustworthy / well-grounded the answer is. <strong>Higher is
            better</strong> &mdash; 100 means fully grounded, low scores suggest
            possible fabrication.
          </FeatureItem>
          <FeatureItem title="Risk level">
            <code className="font-mono">Low</code> /{" "}
            <code className="font-mono">Medium</code> /{" "}
            <code className="font-mono">High</code> &mdash; the inverse of
            confidence. Shown as a colored pill for quick scanning.
          </FeatureItem>
          <FeatureItem title="Sampling rate">
            Any whole <code className="font-mono">1&ndash;100%</code> (with
            1/5/10/25/50/100 presets). Lower rates cut evaluation cost; 100%
            evaluates every successful response.
          </FeatureItem>
          <FeatureItem title="Explanation">
            One or two sentences from the judge naming the main concern (or
            confirming the answer looks well-grounded).
          </FeatureItem>
        </ul>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Reviewing evaluations
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Open{" "}
            <Link
              href="/dashboard/hallucination"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              Hallucination Detection
            </Link>{" "}
            (admins only). The page shows summary stats &mdash; total evaluated,
            average confidence, and the low/medium/high risk breakdown &mdash; and
            a paginated table of recent evaluations. Click any row to open a
            detail drawer with the full verdict and the captured request and
            response bodies.
          </p>
        </div>

        <Callout tone="info" title="Platform model, not your keys">
          The judge always runs on the platform&apos;s own model &mdash; it{" "}
          <strong>never</strong> uses your connected provider keys or consumes
          your provider quota. The judge&apos;s own cost is absorbed by the
          platform and is not added to your request&apos;s{" "}
          <code className="font-mono">cost_usd</code>.
        </Callout>

        <Callout tone="info" title="Seeing request & response bodies">
          The detail drawer shows the prompt and completion only when{" "}
          <a href="#payload-logging" className="font-medium underline underline-offset-2">
            payload logging
          </a>{" "}
          is enabled for your organization &mdash; the verdict is always stored,
          but the bodies come from the same capture the Request Logs viewer uses.
          Enable it under Organization settings to see them (it applies to new
          calls only).
        </Callout>

        <Callout tone="warning" title="Only successful responses are sampled">
          Errored, blocked, and disconnected requests are never evaluated. When
          detection is disabled or a request isn&apos;t selected by sampling, the
          feature is skipped entirely &mdash; no judge call, nothing stored.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="cost-governance"
        title="Cost Governance"
        description="Cap and monitor your organization's AI spend with a monthly budget. Set a dollar limit, choose what happens when you hit it, and get email alerts as you approach it — all configured in the dashboard, with nothing to add to your request body."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Budgets are <strong>off by default</strong> and fully opt-in. An admin sets a
          monthly limit once in the dashboard; from then on the gateway tracks your
          organization&apos;s spend for the current calendar month and enforces the limit on
          every call made with your gateway keys. While disabled, requests behave exactly as
          before, with zero added latency.
        </p>

        <Callout tone="info" title="How enforcement decides — before the model runs">
          The budget check runs <em>before</em> the provider is called, using your{" "}
          <strong>already-recorded</strong> spend. So the request that <em>tips</em> you over
          the limit is always allowed (its cost isn&apos;t known until the provider responds)
          &mdash; it&apos;s the <em>next</em> requests that are blocked or rerouted. Example:
          budget <code className="font-mono">$100</code>, recorded spend{" "}
          <code className="font-mono">$99.90</code> &rarr; the request is allowed because
          you&apos;re still under budget. After it completes, your spend is updated and
          subsequent requests follow your policy.
        </Callout>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          The three enforcement policies
        </h3>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Notify Only">
            Requests always continue. You still get threshold alert emails &mdash; useful for
            visibility without ever interrupting traffic.
          </FeatureItem>
          <FeatureItem title="Hard Stop">
            Once over budget, further requests are rejected with{" "}
            <code className="font-mono">403 budget_exceeded</code> before reaching any
            provider, so they cost nothing.
          </FeatureItem>
          <FeatureItem title="Fallback Model">
            Once over budget, requests are automatically rerouted to a cheaper model you
            configure &mdash; so traffic keeps flowing at lower cost instead of being blocked.
          </FeatureItem>
        </ul>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          What your callers see when blocked
        </h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Under <strong>Hard Stop</strong>, an over-budget request returns a standard
          OpenAI-style error and never reaches the provider:
        </p>
        <CodeBlock
          language="json"
          code={`HTTP 403
{ "error": { "message": "Organization monthly budget exceeded.",
             "type": "budget_exceeded", "code": "budget_exceeded" } }`}
        />

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          Fallback Model — safe by design
        </h3>
        <ul className="ml-5 list-disc text-sm text-zinc-700 marker:text-zinc-400 dark:text-zinc-300">
          <li>
            Pick the fallback from the model list on the Cost Governance page. The gateway
            only ever reroutes to a provider your organization has{" "}
            <Link
              href="/dashboard/provider-keys"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              configured a key
            </Link>{" "}
            for &mdash; it never calls a provider you haven&apos;t set up.
          </li>
          <li>
            If the configured fallback isn&apos;t available (no key, or an unknown model),
            the request is <strong>allowed through</strong> to its original model rather than
            failed &mdash; budget control never takes your app down.
          </li>
          <li>
            Reroutes are recorded as a <code className="font-mono">fallback_applied</code>{" "}
            action and shown under <span className="font-medium">Recent alerts &amp; actions</span>.
          </li>
        </ul>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          Spend alerts
        </h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          When your spend crosses an alert threshold, the gateway emails your{" "}
          <strong>organization admins</strong>. Each threshold fires{" "}
          <strong>once per billing period</strong>, so you won&apos;t be spammed &mdash;
          crossing 80%, then 90%, then 100% sends three emails total for the month.
        </p>
        <Callout tone="info" title="Enforcement never depends on email">
          Alerts are best-effort. If email delivery isn&apos;t configured or fails, budget
          tracking and enforcement still work exactly the same &mdash; you simply don&apos;t
          get the notification.
        </Callout>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          Budget status &amp; dashboard
        </h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          The Cost Governance page shows your monthly budget, current spend, remaining
          budget, usage percentage, the active enforcement policy, and recent alerts. A
          summary also appears on your main dashboard. The status reads at a glance:
        </p>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Healthy">
            Under 80% of the monthly budget used.
          </FeatureItem>
          <FeatureItem title="Near budget limit">
            80% or more used &mdash; a heads-up before you hit the cap.
          </FeatureItem>
          <FeatureItem title="Budget exceeded">
            Over 100%. A prominent warning shows the amount exceeded, the active policy, and
            whether requests are currently <strong>Allowed</strong>,{" "}
            <strong>Blocked</strong>, or <strong>Routed to a fallback model</strong>.
          </FeatureItem>
          <FeatureItem title="Raise the limit to recover">
            Increasing the monthly limit takes effect right away &mdash; if you raise it
            above your current spend, requests resume immediately under any policy.
          </FeatureItem>
        </ul>

        <Callout tone="info" title="In your request logs">
          Requests from a budget-enabled org carry budget context for reporting:{" "}
          <code className="font-mono">budget_limit_usd</code>,{" "}
          <code className="font-mono">budget_usage_percent</code>,{" "}
          <code className="font-mono">budget_policy</code>, and{" "}
          <code className="font-mono">budget_action</code> (one of{" "}
          <code className="font-mono">none</code>,{" "}
          <code className="font-mono">alert_sent</code>,{" "}
          <code className="font-mono">fallback_applied</code>,{" "}
          <code className="font-mono">request_blocked</code>). Your full request history
          remains the source of truth for spend reconciliation.
        </Callout>

        <Callout tone="info" title="V1 scope">
          Budgets are <strong>organization-level</strong> for now. Per-project and per-API-key
          budgets aren&apos;t available yet.
        </Callout>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          Billing history
        </h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          The Cost Governance page includes a <span className="font-medium">Billing history</span>{" "}
          table showing past calendar months: total spend, budget limit, usage percentage,
          and whether the period ended over budget. Use it to reconcile monthly spend
          after each period closes.
        </p>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="cost-forecast"
        title="Cost forecast"
        description="A daily projection of your organization's month-end AI spend — overall and by provider/model — compared against your Cost Governance budget target, with proactive alerts when you're on track to cross a threshold before the month ends."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Budgets tell you what you&apos;ve <em>already</em> spent; the forecast
          tells you where you&apos;re <em>headed</em>. Once a day a background sweep
          reads your request history, projects your total spend for the current
          billing month, and stores a snapshot. The result appears on the{" "}
          <Link
            href="/dashboard/cost-governance"
            className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
          >
            Cost Governance
          </Link>{" "}
          page as a &ldquo;Spend forecast&rdquo; panel: projected month-end spend,
          percentage of your budget target, projected overage or headroom, and
          per-provider and per-model breakdowns. The budget target and alert
          thresholds are shared with Cost Governance.
        </p>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How the projection is calculated
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Two methods are computed from your spend so far this month; the more
            trustworthy one is shown (the label on the panel tells you which).
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FeatureItem title="Run-rate (the floor)">
              Spend so far ÷ days elapsed, extended across the full month. Simple
              and dependable &mdash; used when there isn&apos;t enough history for a
              trend.
            </FeatureItem>
            <FeatureItem title="Trend">
              A regression over your recent daily spend (default trailing 30 days,
              quiet days counted as $0), extrapolated across the remaining days.
              Captures ramping or declining usage.
            </FeatureItem>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Confidence
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every forecast carries a confidence label so you know how much to trust
            it &mdash; thin history is surfaced honestly rather than presented as
            precise.
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FeatureItem title="High">
              ≥ 14 days of usage this window and a good regression fit. Uses the
              trend projection.
            </FeatureItem>
            <FeatureItem title="Medium">
              ≥ 7 days of usage. Uses the trend projection.
            </FeatureItem>
            <FeatureItem title="Low">
              Sparse history (or the first day of the month). Falls back to the
              run-rate projection.
            </FeatureItem>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Proactive alerts
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When your Cost Governance budget is enabled, the sweep also warns you{" "}
            <em>before</em> you overspend. The first time you&apos;re projected to
            cross one of your budget&apos;s alert thresholds (e.g. 80% / 90% / 100%)
            this month, org admins get an email and a{" "}
            <code className="font-mono">forecast_alert</code> entry is added to the
            &ldquo;Recent alerts &amp; actions&rdquo; list on the Cost Governance
            page. Each threshold alerts at most once per billing period, separate from
            the actual-spend alerts your budget already sends.
          </p>
        </div>

        <Callout tone="info" title="What you need for a forecast">
          The forecast needs some request history in the current month to project
          from &mdash; a brand-new month or org shows nothing until usage
          accumulates, and the panel shows an empty state until the first daily
          snapshot exists. Target comparison (percentage, overage, cross-date, and
          proactive alerts) requires a Cost Governance budget to be configured.
          Without a budget, the spend projection is still shown, just without target
          context.
        </Callout>

        <Callout tone="warning" title="Updated once a day">
          The forecast is a projection, not live spend, and refreshes on a daily
          schedule &mdash; the spend-to-date it&apos;s based on can be up to a day
          old. For your authoritative current spend, use the Cost Governance budget
          status. Forecasting is enabled by your gateway operator; if no forecast
          appears, the daily sweep may not be turned on for your deployment.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="cost-anomaly"
        title="Cost anomaly detection"
        description="A daily check that flags days when your AI spend spikes far above normal — for example a typical $18/day organization that suddenly spends $420 (23× normal). It catches runaway loops, leaked keys, and bad deploys long before a monthly budget would notice."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Budgets watch your monthly total and the forecast predicts where the
          month is headed &mdash; but neither reacts to a sudden one-day jump.
          Anomaly detection fills that gap. Once a day a background sweep compares{" "}
          <strong>yesterday&apos;s</strong> spend against your{" "}
          <strong>typical daily spend</strong>, and when the day is a configured
          multiple above normal it records an anomaly and emails your organization
          admins: &ldquo;AI spending increased 23× compared to normal.&rdquo;
        </p>

        <Callout tone="info" title="Independent of your budget">
          Anomaly detection works whether or not you&apos;ve set a monthly budget.
          It&apos;s configured on the same{" "}
          <Link
            href="/dashboard/cost-governance"
            className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
          >
            Cost Governance
          </Link>{" "}
          page but has its own toggle &mdash; useful even for teams that don&apos;t
          want a hard spend cap.
        </Callout>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          How a spike is detected
        </h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          The sweep evaluates the <strong>previous complete day</strong> (a full 24
          hours, UTC), so there are no noisy half-day readings. It compares that
          day to a baseline and flags it when the ratio clears your threshold.
        </p>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Typical daily spend (baseline)">
            The average of your daily spend over the trailing 30 days, with quiet
            days counted as $0. This is your &ldquo;normal.&rdquo;
          </FeatureItem>
          <FeatureItem title="Increase (the ratio)">
            Yesterday&apos;s spend ÷ the baseline. A day is flagged when this is at
            least your <strong>threshold multiplier</strong> (default{" "}
            <code className="font-mono">3×</code>).
          </FeatureItem>
        </ul>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          Settings you control
        </h3>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FeatureItem title="Enable detection">
            A single toggle on the Cost Governance page&apos;s{" "}
            <span className="font-medium">Anomaly detection</span> section. Off by
            default.
          </FeatureItem>
          <FeatureItem title="Alert threshold (× average)">
            How many times above normal counts as an anomaly. Lower is more
            sensitive; the default <code className="font-mono">3×</code> catches
            real spikes without noise.
          </FeatureItem>
          <FeatureItem title="Minimum daily spend">
            An absolute floor (default <code className="font-mono">$1</code>). Days
            below it are never flagged, so a jump from $0.01 to $0.10 won&apos;t
            alert.
          </FeatureItem>
        </ul>

        <Callout tone="info" title="Built-in noise control">
          Beyond the minimum-spend floor, detection also waits until you have{" "}
          <strong>at least 7 days of usage</strong> before flagging anything &mdash;
          so a brand-new or sporadic organization won&apos;t get false alarms while
          its baseline is still forming.
        </Callout>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          Where anomalies appear
        </h3>
        <ul className="ml-5 list-disc text-sm text-zinc-700 marker:text-zinc-400 dark:text-zinc-300">
          <li>
            A <span className="font-medium">Detected anomalies</span> feed in the{" "}
            <span className="font-medium">Anomaly detection</span> section of the
            Cost Governance page &mdash; each row shows the day, its spend, your
            typical daily spend, and the increase (e.g.{" "}
            <span className="font-medium">23× normal</span>).
          </li>
          <li>
            A compact alert on your <span className="font-medium">main dashboard</span>{" "}
            surfacing the most recent spike, so you notice it without digging.
          </li>
          <li>
            An <code className="font-mono">anomaly_detected</code> entry under{" "}
            <span className="font-medium">Recent alerts &amp; actions</span>, plus an
            email to your organization admins.
          </li>
        </ul>

        <Callout tone="info" title="One alert per spike">
          Each day can produce at most one anomaly. If the daily check runs more
          than once for the same day, it won&apos;t create duplicate records or send
          duplicate emails &mdash; you get exactly one notification per spike.
        </Callout>

        <Callout tone="warning" title="Runs once a day">
          Detection is a daily background check on the previous complete day, not a
          live monitor &mdash; a spike is reported the following day, not in real
          time. Email alerts are best-effort and require your operator to have email
          configured; detection is enabled by your gateway operator, so if nothing
          appears the daily sweep may not be turned on for your deployment.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="what-if"
        title="What-if calculator"
        description="Estimate how much you'd save by moving a feature's traffic to a cheaper model — for example, 'if all chat traffic on GPT-5 had run on GPT-4.1 Mini, how much would we have saved this month?' It reprices your real request history against another model, without touching live traffic."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Budgets, forecasts, and anomaly detection tell you about the spend you{" "}
          <em>have</em>. The what-if calculator helps you decide what to change: it
          takes a slice of your past requests &mdash; one feature running on one
          model over a time range &mdash; and reprices it at a different model&apos;s
          rates. You see what you actually paid next to what it would have cost, so a
          model swap becomes a number instead of a guess. It lives as the{" "}
          <Link
            href="/dashboard/cost-governance"
            className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
          >
            Cost Governance
          </Link>{" "}
          page&apos;s <span className="font-medium">What-if calculator</span> tab.
        </p>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          What you choose
        </h3>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Time range">
            The window to simulate &mdash; last 7 / 30 / 90 days, or this month
            (month-to-date, UTC).
          </FeatureItem>
          <FeatureItem title="Feature">
            Which feature&apos;s traffic to simulate. The list is built from the{" "}
            <code className="font-mono">feature</code> tags on your logged requests.
          </FeatureItem>
          <FeatureItem title="Current model">
            The model that actually served that feature. Only models that really ran
            for the chosen feature are offered.
          </FeatureItem>
          <FeatureItem title="Switch to">
            The model to reprice against &mdash; any model in the catalog.
          </FeatureItem>
        </ul>

        <h3 className="mt-2 text-sm font-semibold text-foreground">
          Reading the result
        </h3>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FeatureItem title="Actual (baseline)">
            What you actually paid for that slice &mdash; the sum of recorded costs.
          </FeatureItem>
          <FeatureItem title="Projected on target">
            What the same traffic would have cost at the target model&apos;s rates.
          </FeatureItem>
          <FeatureItem title="Estimated savings">
            Baseline minus projected. If the target is more expensive it flips to{" "}
            <span className="font-medium">extra cost</span> rather than hiding it.
          </FeatureItem>
        </ul>

        <Callout tone="info" title="Needs feature-tagged traffic">
          The calculator groups by the <code className="font-mono">feature</code> tag
          you attach via request <code className="font-mono">metadata</code> (e.g.{" "}
          <code className="font-mono">{`metadata: { feature: "chat" }`}</code>).
          Requests without a feature tag won&apos;t show up in the picker &mdash; see{" "}
          <Link
            href="#metadata"
            className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
          >
            Metadata &amp; tags
          </Link>
          . Only successful requests are counted; a target model with no pricing
          can&apos;t be simulated.
        </Callout>

        <Callout tone="warning" title="A directional estimate, not a quote">
          The simulation reuses the token counts from your original requests.
          Different models tokenize text differently, vary in how much they output,
          cache differently, and reasoning models spend hidden reasoning tokens &mdash;
          so treat the figure as a well-grounded estimate, not an exact bill. For
          reasoning-model sources (o-series / GPT-5) the projected cost is slightly
          overstated, so your real savings are likely a little higher than shown.
        </Callout>

        <Callout tone="info" title="Read-only and admin-only">
          The calculator only reads historical logs &mdash; it never changes routing,
          adds latency, or affects live requests. Like the rest of Cost Governance,
          it&apos;s available to organization admins.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="vision"
        title="Vision"
        description="Pass image_url parts as you would with OpenAI directly. Base64 data URLs work too."
      >
        <Callout tone="warning" title="Body size cap: 25 MB">
          The proxy accepts request bodies up to 25 MB to fit base64-encoded
          images. If you&apos;re sending several large images in one call,
          send remote URLs instead of inlining the bytes.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="tools"
        title="Tool calling"
        description="Function/tool calling on OpenAI routes passes your tools array and the model's tool_calls response through unchanged. On Anthropic routes, tools are translated to the Messages API schema (OpenAI tools[].function → Anthropic input_schema) and tool_calls are translated back."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          When the model returns <code className="font-mono">tool_calls</code>,
          run your function locally and continue the conversation with a{" "}
          <code className="font-mono">tool</code> role message containing the
          result.
        </p>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="structured"
        title="Structured outputs & JSON mode"
        description="response_format and parse() helpers (including zodResponseFormat) pass through unchanged."
      >
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          <code className="font-mono">message.parsed</code> is fully typed from
          your Zod schema. Plain JSON mode (
          <code className="font-mono">response_format: &#123; type: &quot;json_object&quot; &#125;</code>
          ), tool-augmented JSON, and the full structured-outputs schema flow
          all work the same way they do against OpenAI directly.
        </p>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="responses"
        title="Responses API"
        description="Axion also fronts OpenAI's Responses API at POST /v1/responses. Use the same client — call openai.responses.create() instead of chat.completions.create(). This route is OpenAI-only: it's a pure passthrough with no translation, so your Responses SDK sees OpenAI's native shape unchanged."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Streaming
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Set <code className="font-mono">stream: true</code> and iterate the
            typed event stream. Axion forwards OpenAI&apos;s SSE bytes
            verbatim, so first-token latency matches calling OpenAI directly.
          </p>
          <CodeBlock language="typescript" code={RESPONSES_STREAM_TS} />
          <Callout tone="info" title="Usage is captured without a flag">
            Unlike <code className="font-mono">chat/completions</code> &mdash;
            where the gateway injects{" "}
            <code className="font-mono">stream_options.include_usage</code>{" "}
            &mdash; the Responses API always reports token usage on the
            terminal <code className="font-mono">response.completed</code>{" "}
            event. Axion reads it from there to write the log row; you
            don&apos;t set anything.
          </Callout>
        </div>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="OpenAI models only">
            A <code className="font-mono">claude-*</code> model (or any
            non-OpenAI route) returns{" "}
            <code className="font-mono">400 unsupported_provider</code> before
            any upstream call &mdash; only OpenAI has a Responses API. Force
            the route for a custom name with an{" "}
            <code className="font-mono">openai/</code> prefix.
          </FeatureItem>
          <FeatureItem title="Native metadata">
            The Responses API supports{" "}
            <code className="font-mono">metadata</code> natively, so your tags
            are forwarded to OpenAI <em>and</em> stored on the request log row.
            Same 16-key / 64-char / 512-char limits as{" "}
            <a href="#metadata" className="font-medium underline underline-offset-2">
              chat metadata
            </a>
            .
          </FeatureItem>
          <FeatureItem title="Same logging & cost">
            Each call writes a <code className="font-mono">request_logs</code>{" "}
            row with <code className="font-mono">input_tokens</code>,{" "}
            <code className="font-mono">output_tokens</code>,{" "}
            <code className="font-mono">cached_input_tokens</code>,{" "}
            <code className="font-mono">reasoning_tokens</code>, and{" "}
            <code className="font-mono">cost_usd</code> &mdash; identical
            pricing table to chat completions.
          </FeatureItem>
          <FeatureItem title="Same operational guarantees">
            Bring-your-own OpenAI key, a configurable upstream timeout
            (5-minute default; <code className="font-mono">timeout.perAttemptMs</code>{" "}
            / <code className="font-mono">totalMs</code>), automatic 429/5xx
            retries, and forwarded{" "}
            <code className="font-mono">x-gateway-request-id</code>,{" "}
            <code className="font-mono">x-request-id</code> /{" "}
            <code className="font-mono">x-ratelimit-*</code> headers &mdash;
            all work as on the chat route. There is{" "}
            <strong>no provider fallback chain</strong> on this route (single
            upstream attempt only).
          </FeatureItem>
        </ul>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Retrieve, cancel, and delete
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Stateful Responses sub-resources are supported for polling background
            jobs and managing stored responses:
          </p>
          <ul className="ml-5 list-disc text-sm text-zinc-700 marker:text-zinc-400 dark:text-zinc-300">
            <li>
              <code className="font-mono">GET /v1/responses/&#123;id&#125;</code>{" "}
              — retrieve or poll (supports{" "}
              <code className="font-mono">?stream=true&amp;starting_after=N</code>)
            </li>
            <li>
              <code className="font-mono">POST /v1/responses/&#123;id&#125;/cancel</code>{" "}
              — cancel a background response
            </li>
            <li>
              <code className="font-mono">DELETE /v1/responses/&#123;id&#125;</code>{" "}
              — delete a stored response
            </li>
          </ul>
          <Callout tone="warning" title="Background mode billing">
            Sub-resource calls (retrieve, cancel, delete) log zero tokens and no
            cost. For <code className="font-mono">background: true</code> creates,
            usage may not be captured on the initial create when OpenAI returns{" "}
            <code className="font-mono">queued</code> — poll until completion to
            see full usage on a retrieve.
          </Callout>
          <Callout tone="info" title="Guardrails">
            Organization guardrails apply to{" "}
            <code className="font-mono">POST /v1/responses</code> creates, not to
            retrieve/cancel/delete sub-resources (they carry no user prompt).
          </Callout>
        </div>

        <Callout tone="info">
          The gateway-only{" "}
          <code className="font-mono">provider_options</code> envelope is
          stripped before forwarding; every other field on the body is the
          Responses API&apos;s own schema and passes through untouched. An
          OpenAI key must be stored under{" "}
          <Link
            href="/dashboard/provider-keys"
            className="font-medium underline underline-offset-2"
          >
            Provider Keys
          </Link>{" "}
          or the call returns{" "}
          <code className="font-mono">400 missing_provider_key</code>.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="models"
        title="List models"
        description="GET /v1/models lets you call openai.models.list() against the gateway. It forwards your organization's OpenAI key to OpenAI's live model list and returns the response verbatim — a handy way to confirm a stored key still works."
      >
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="OpenAI only">
            Only OpenAI exposes a native{" "}
            <code className="font-mono">/v1/models</code> endpoint, so this
            route always uses your OpenAI key. There is no Anthropic
            equivalent through the gateway.
          </FeatureItem>
          <FeatureItem title="Not logged">
            A models call is a control-plane read with no tokens, model, or
            cost &mdash; so it does <em>not</em> write a{" "}
            <code className="font-mono">request_logs</code> row. It won&apos;t
            appear in your request history.
          </FeatureItem>
          <FeatureItem title="Live key check">
            The list reflects exactly what your stored OpenAI key can access.
            A revoked or wrong key surfaces as OpenAI&apos;s own{" "}
            <code className="font-mono">401</code>, forwarded verbatim &mdash;
            so this is the cheapest way to validate a provider key.
          </FeatureItem>
          <FeatureItem title="List only">
            Only <code className="font-mono">GET /v1/models</code> (list) is
            proxied. Retrieving a single model by id
            (<code className="font-mono">/v1/models/&#123;id&#125;</code>) is
            not routed yet and returns 501.
          </FeatureItem>
        </ul>
        <Callout tone="info">
          Requires an OpenAI key under{" "}
          <Link
            href="/dashboard/provider-keys"
            className="font-medium underline underline-offset-2"
          >
            Provider Keys
          </Link>
          ; without one the gateway returns{" "}
          <code className="font-mono">400 missing_provider_key</code>. This is a
          body-less route, so the timeout is the fixed 5-minute default (not
          caller-configurable here); the same{" "}
          <code className="font-mono">x-gateway-request-id</code>, forwarded{" "}
          <code className="font-mono">x-request-id</code> /{" "}
          <code className="font-mono">x-ratelimit-*</code> headers apply as on
          the chat route.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="endpoints"
        title="Endpoints"
        description="A single chat/completions route fronts every provider — pick OpenAI or Anthropic via the model name. Anything not listed as available returns 501 from the gateway."
      >
        <div className="flex flex-col gap-2">
          <EndpointRow
            method="POST"
            path="/openai/v1/chat/completions"
            status="supported"
            note="OpenAI + Anthropic, streaming + non-streaming"
          />
          <EndpointRow
            method="POST"
            path="/openai/v1/responses"
            status="supported"
            note="OpenAI only, streaming + non-streaming"
          />
          <EndpointRow
            method="GET"
            path="/openai/v1/responses/:id"
            status="supported"
            note="Retrieve or poll; ?stream=true supported"
          />
          <EndpointRow
            method="POST"
            path="/openai/v1/responses/:id/cancel"
            status="supported"
            note="Cancel a background response"
          />
          <EndpointRow
            method="DELETE"
            path="/openai/v1/responses/:id"
            status="supported"
            note="Delete a stored response"
          />
          <EndpointRow
            method="GET"
            path="/health"
            status="supported"
            note="liveness + DB connectivity check"
          />
          <EndpointRow
            method="GET"
            path="/me"
            status="supported"
            note="auth context for the current key/session"
          />
          <EndpointRow
            method="GET"
            path="/openai/v1/models"
            status="supported"
            note="OpenAI only, lists models the stored key can access"
          />
          <EndpointRow
            method="POST"
            path="/openai/v1/embeddings"
            status="planned"
          />
          <EndpointRow
            method="POST"
            path="/openai/v1/audio/*"
            status="planned"
          />
          <EndpointRow
            method="POST"
            path="/openai/v1/images/*"
            status="planned"
          />
        </div>
        <Callout tone="info">
          The proxy also accepts a Clerk dashboard session as an auth
          fallback. Most callers should only use{" "}
          <code className="font-mono">ag_live_&hellip;</code> bearer tokens
          &mdash; the session fallback exists for dashboard-side debugging
          and is not part of the public contract.
        </Callout>
        <Callout tone="info" title="Control-plane endpoints have a 15s timeout">
          The lightweight control-plane routes &mdash;{" "}
          <code className="font-mono">/health</code>,{" "}
          <code className="font-mono">/me</code>,{" "}
          <code className="font-mono">/provider-keys</code>, and{" "}
          <code className="font-mono">/api-keys</code> &mdash; are bounded by a
          15s server-side handler timeout; a stalled database round-trip is
          aborted and returns{" "}
          <a href="#errors" className="font-medium underline underline-offset-2">
            503
          </a>
          . The <code className="font-mono">/openai</code> proxy routes are
          exempt &mdash; they use the configurable{" "}
          <a href="#reliability" className="font-medium underline underline-offset-2">
            timeout
          </a>{" "}
          field instead, so slow streaming and reasoning calls are never cut
          off by this limit.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="errors"
        title="Errors"
        description="Errors fall into two classes. Upstream OpenAI errors are forwarded verbatim — same status code, same body. Errors originating in Axion use the shapes below."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Catch <code className="font-mono">OpenAI.APIError</code> the same way
          you would against OpenAI directly. Upstream provider errors keep their
          original status and body; gateway-originated errors use{" "}
          <code className="font-mono">gateway_error</code>,{" "}
          <code className="font-mono">configuration_error</code>, or{" "}
          <code className="font-mono">invalid_request_error</code>.
        </p>
        <div className="flex flex-col gap-3">
          <ErrorRow
            status="401"
            type="(no error type)"
            meaning='{ "error": "Invalid or revoked API key." }'
            fix="Your ag_live_… key is missing, wrong, or revoked. Issue a new one in API Keys."
          />
          <ErrorRow
            status="400"
            type="configuration_error · missing_provider_key"
            meaning="Your organization hasn't stored a key for the provider this call targets (OpenAI or Anthropic)."
            fix="An admin needs to add the matching provider key under Provider Keys."
          />
          <ErrorRow
            status="400"
            type="invalid_request_error · unknown_model"
            meaning="No adapter recognized the model name."
            fix="Use an OpenAI id (gpt-4o-mini, gpt-4.1, o4-mini …), an Anthropic id (claude-…), or a namespaced prefix (openai/foo, anthropic/foo) to force-route."
          />
          <ErrorRow
            status="400"
            type="invalid_request_error · unsupported_provider"
            meaning="A non-OpenAI model (e.g. claude-…) was sent to POST /v1/responses."
            fix="The Responses API is OpenAI-only. Use an OpenAI model there, or call /v1/chat/completions for Anthropic routes."
          />
          <ErrorRow
            status="400"
            type="invalid_request_error (Anthropic translation)"
            meaning="The OpenAI-shaped request can't be translated into a valid Anthropic Messages request — e.g. system-only messages with no user/assistant turn."
            fix="Add a user message. Translation errors surface as 400 with the adapter's reason, not a 502."
          />
          <ErrorRow
            status="499"
            type="gateway_error"
            meaning="Client closed the request before the upstream finished."
            fix="The gateway logs this as client_disconnected. Usually a timeout or cancelled fetch on your end."
          />
          <ErrorRow
            status="504"
            type="gateway_error"
            meaning="Upstream exceeded a timeout — either the whole-request timeout.totalMs (5-minute default) or, on the last attempt, timeout.perAttemptMs."
            fix="Mostly affects slow reasoning calls. Retry, raise timeout.totalMs (up to 600s), or split the work — the gateway will not extend totalMs to fit the chain."
          />
          <ErrorRow
            status="502"
            type="gateway_error"
            meaning="Network failure between gateway and the upstream provider."
            fix="The gateway already exhausted its retries (429 + 5xx, jittered backoff; up to retry.maxAttempts, default 3) and any configured fallback targets. Retry your request — if persistent, check the provider's status page."
          />
          <ErrorRow
            status="403"
            type="guardrail_blocked"
            meaning="A safety guardrail blocked the request (PII, prompt injection, or keyword)."
            fix="Review Guardrails settings and Recent violations. Change the action to Warn/Detect to audit before enforcing, or adjust the rule."
          />
          <ErrorRow
            status="400"
            type="guardrail_limit_exceeded"
            meaning="A safety guardrail rejected the request (max input tokens)."
            fix="Shorten the prompt or raise the limit in Guardrails."
          />
          <ErrorRow
            status="403"
            type="budget_exceeded"
            meaning="Organization monthly budget exceeded under Hard Stop policy."
            fix="Raise the monthly limit in Cost Governance, switch to Notify Only or Fallback Model, or wait until the next calendar month."
          />
          <ErrorRow
            status="501"
            type="invalid_request_error · unsupported_endpoint"
            meaning="The path is not supported by this gateway (e.g. embeddings, audio, or an unmatched /openai route)."
            fix="Use a supported endpoint from the Endpoints table, or call the provider directly for unproxied routes."
          />
          <ErrorRow
            status="503"
            type="(control-plane timeout)"
            meaning="A control-plane endpoint — /me, /provider-keys, /api-keys, or /health — stalled on its database round-trip past the gateway's 15s server-side handler timeout."
            fix='Transient — the gateway aborts the stalled query and returns { "error": "Request timed out" }, then you retry. This timeout does NOT apply to /openai proxy calls, which are bounded by the configurable timeout field (504) instead.'
          />
        </div>
        <Callout tone="info" title="Streaming clients">
          When a request fails after the SSE stream has started, the gateway
          emits a synthetic <code className="font-mono">event: error</code>{" "}
          chunk followed by <code className="font-mono">data: [DONE]</code>{" "}
          so your SSE parser doesn&apos;t hang. The OpenAI SDK surfaces this
          as a thrown error from the async iterator.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="best-practices"
        title="Best practices"
        description="Defaults that pay off as soon as you have more than one app or environment."
      >
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="One gateway key per environment">
            Issue separate <code className="font-mono">production</code>,{" "}
            <code className="font-mono">staging</code>, and{" "}
            <code className="font-mono">local</code> keys. Revoke without
            touching the others.
          </FeatureItem>
          <FeatureItem title="Server-side only">
            Never ship <code className="font-mono">ag_live_&hellip;</code>{" "}
            keys to a browser bundle &mdash; they grant full access to your
            organization&apos;s underlying OpenAI key.
          </FeatureItem>
          <FeatureItem title="Tag with metadata">
            Include <code className="font-mono">env</code>,{" "}
            <code className="font-mono">feature</code>, and{" "}
            <code className="font-mono">customer_user_id</code> on every call.
            It costs nothing and makes the request log usable for cost
            attribution and abuse investigation.
          </FeatureItem>
          <FeatureItem title="Let the gateway retry & fail over">
            Axion retries 429 and 5xx (except 501) with jittered backoff,
            honoring <code className="font-mono">Retry-After</code> &mdash; 3
            attempts by default, tunable 1&ndash;5 via{" "}
            <code className="font-mono">retry.maxAttempts</code>. Add{" "}
            <a href="#reliability" className="font-medium underline underline-offset-2">
              fallback targets
            </a>{" "}
            to fail over to another provider. Disable client-side retries on
            transient failures to avoid amplification.
          </FeatureItem>
          <FeatureItem title="Set generous SDK timeouts">
            The proxy allows requests up to 5 minutes by default (tunable to
            600s via{" "}
            <a href="#reliability" className="font-medium underline underline-offset-2">
              timeout.totalMs
            </a>
            ); SDK clients often default to 10 minutes. If you use{" "}
            <code className="font-mono">o1-pro</code> or other slow models,
            keep your SDK timeout ≥ the gateway&apos;s{" "}
            <code className="font-mono">totalMs</code>.
          </FeatureItem>
          <FeatureItem title="Read the request id on failures">
            On any error, capture{" "}
            <code className="font-mono">x-gateway-request-id</code> from the
            response for Axion support, and{" "}
            <code className="font-mono">x-request-id</code> if you need to
            escalate with the upstream provider. Both are stored on the request
            log row.
          </FeatureItem>
          <FeatureItem title="Don't pad timeouts for logging">
            Request logging is{" "}
            <a href="#log-fields" className="font-medium underline underline-offset-2">
              fire-and-forget
            </a>{" "}
            &mdash; written in the background after your response is flushed, so
            it adds no latency to your call. Size your SDK timeout to the model,
            not to logging; a slow database can never stall your request.
          </FeatureItem>
        </ul>
      </Section>

      {active === "best-practices" ? (
        <footer className="rounded-2xl border border-border/60 bg-gradient-to-br from-muted/40 to-card/80 px-6 py-5 shadow-sm">
          <p className="text-sm leading-relaxed text-muted-foreground">
            When routing to OpenAI, anything{" "}
            <code className="font-mono">chat/completions</code> accepts &mdash;
            tool calling, JSON mode, vision, structured outputs, reasoning
            models, parallel tool calls, seed, logprobs &mdash; works through
            Axion unchanged. When routing to Anthropic, the gateway
            translates messages, tools, vision, and streaming SSE on the fly;
            OpenAI-only fields are silently dropped &mdash; see{" "}
            <a href="#anthropic" className="font-medium underline underline-offset-2">
              Anthropic
            </a>
            . OpenAI routes pass through unchanged &mdash; see{" "}
            <a href="#openai" className="font-medium underline underline-offset-2">
              OpenAI
            </a>
            . OpenAI&apos;s{" "}
            <a href="#responses" className="font-medium underline underline-offset-2">
              Responses API
            </a>{" "}
            and{" "}
            <a href="#models" className="font-medium underline underline-offset-2">
              model listing
            </a>{" "}
            are also proxied (OpenAI only). Other OpenAI endpoints (embeddings,
            audio, images, batch) aren&apos;t proxied yet; track them on the{" "}
            <a href="#endpoints" className="font-medium underline underline-offset-2">
              Endpoints
            </a>{" "}
            table.
          </p>
        </footer>
      ) : null}

          <PrevNext active={active} />
        </main>

        {/* ── Right on-page TOC (fixed; scrolls independently when tall) ── */}
        <aside className="docs-scroll hidden min-h-0 w-52 shrink-0 overflow-y-auto overscroll-y-contain pb-4 xl:block">
          <DocsToc active={active} />
        </aside>
      </div>
    </ActivePageContext.Provider>
  );
}
