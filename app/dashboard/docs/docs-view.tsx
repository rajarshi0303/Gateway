"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CodeBlock } from "@/components/code-block";
import { DocsNav, DocsMobileNav } from "./docs-nav";
import { DOC_PAGES, PAGE_IDS, DEFAULT_PAGE } from "./docs-pages";

// The active page id, shared with every <Section> so non-active ones unmount.
const ActivePageContext = createContext<string>(DEFAULT_PAGE);

// --- Code samples ----------------------------------------------------------

const CONFIG_TS = `import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: "http://localhost:5000/openai/v1",
  apiKey: process.env.AI_GATE_API_KEY,
});`;

const CONFIG_PY = `from openai import OpenAI
import os

client = OpenAI(
    base_url="http://localhost:5000/openai/v1",
    api_key=os.environ["AI_GATE_API_KEY"],
)`;

const CHAT_TS = `const completion = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    { role: "user", content: "Hello, world!" },
  ],
});

console.log(completion.choices[0].message.content);
// => "Hello! How can I help you today?"`;

const STREAM_TS = `const stream = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Tell me a short story." }],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}`;

const METADATA_TS = `await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hi" }],
  // Gateway-level tags. Stored on the request log row for analytics
  // and forwarded to OpenAI's own metadata field.
  metadata: {
    feature: "support-bot",
    env: "production",
    end_user_id: "user_12345",
  },
});`;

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

const REQUEST_ID_TS = `const { data, response } = await openai.chat.completions
  .create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "Hi" }],
  })
  .withResponse();

console.log("upstream request id:", response.headers.get("x-request-id"));
console.log("remaining tokens:",    response.headers.get("x-ratelimit-remaining-tokens"));`;

const REASONING_TS = `// Reasoning tokens are billed as output tokens but invisible in the
// message content. The gateway logs them separately so you can audit
// how much of your spend was "thinking".
const completion = await openai.chat.completions.create({
  model: "o4-mini",
  messages: [
    { role: "user", content: "Plan a week-long trip to Tokyo." },
  ],
  reasoning_effort: "medium",
});`;

const VISION_TS = `import fs from "node:fs";

const image = fs.readFileSync("./diagram.png").toString("base64");

await openai.chat.completions.create({
  model: "gpt-4o",
  messages: [
    {
      role: "user",
      content: [
        { type: "text", text: "What's in this image?" },
        {
          type: "image_url",
          image_url: { url: \`data:image/png;base64,\${image}\` },
        },
      ],
    },
  ],
});`;

const TOOLS_TS = `const tools = [{
  type: "function" as const,
  function: {
    name: "get_weather",
    description: "Get the current weather for a city.",
    parameters: {
      type: "object",
      properties: { city: { type: "string" } },
      required: ["city"],
    },
  },
}];

const completion = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "What's the weather in Tokyo?" }],
  tools,
});

const call = completion.choices[0].message.tool_calls?.[0];
console.log(call?.function.name, call?.function.arguments);`;

const JSON_TS = `import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

const Recipe = z.object({
  title: z.string(),
  ingredients: z.array(z.string()),
  steps: z.array(z.string()),
});

const completion = await openai.chat.completions.parse({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Give me a recipe for ramen." }],
  response_format: zodResponseFormat(Recipe, "recipe"),
});

const recipe = completion.choices[0].message.parsed; // fully typed`;

const ERROR_HANDLING_TS = `import OpenAI from "openai";

try {
  await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "Hi" }],
  });
} catch (err) {
  if (err instanceof OpenAI.APIError) {
    console.error(err.status, err.code, err.message);
    // Upstream OpenAI errors come through verbatim.
    // Gateway-originated errors use type: "gateway_error" |
    // "configuration_error" | "invalid_request_error".
  }
  throw err;
}`;

// Multi-provider routing
const ROUTING_OPENAI_TS = `// Provider is inferred from the model name — no SDK changes.
// gpt-*, o<digit>, chatgpt-*, and the legacy davinci-* / babbage-*
// patterns are routed to OpenAI.
await openai.chat.completions.create({
  model: "gpt-4o-mini", // → routed to OpenAI
  messages: [{ role: "user", content: "Hello" }],
});`;

const ROUTING_ANTHROPIC_AUTO_TS = `// A claude-* model name auto-routes to Anthropic and is
// translated to the Messages API on the fly — no SDK changes.
await openai.chat.completions.create({
  model: "claude-3-5-sonnet-latest", // → routed to Anthropic
  messages: [{ role: "user", content: "Hello" }],
});`;

const ROUTING_NAMESPACED_TS = `// Force a provider with a "<provider>/<model>" prefix.
// Useful when a custom or ambiguous model name doesn't match
// the auto-routing regex.
await openai.chat.completions.create({
  model: "anthropic/claude-3-5-sonnet-latest",
  messages: [{ role: "user", content: "Hello" }],
});`;

const ROUTING_OPTIONS_TS = `// provider_options is the gateway envelope:
//   - its sole top-level key overrides routing
//   - its value is a passthrough bag of provider-specific fields
//     that have no OpenAI Chat Completions equivalent
await openai.chat.completions.create({
  // @ts-expect-error gateway-only field, not in OpenAI's types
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

// Reliability: retry + provider fallback (gateway-only request fields)
const RETRY_TS = `// Tune how many times the gateway retries a SINGLE provider on
// transient failures (429 + 5xx, jittered backoff, Retry-After honored).
// Clamped to 1-5; default is 3. Stripped from the body before forwarding.
await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hi" }],
  // @ts-expect-error gateway-only field, not in OpenAI's types
  retry: { maxAttempts: 4 },
});`;

const FALLBACK_TS = `// If the primary provider keeps failing (429 / 5xx / network error
// after its retries are exhausted), the gateway transparently retries
// the SAME request against the next target in order and returns the
// first success. The primary is routed normally by model name; each
// fallback target names an explicit provider + model.
await openai.chat.completions.create({
  model: "gpt-4o", // primary
  messages: [{ role: "user", content: "Summarize this incident report." }],
  // @ts-expect-error gateway-only fields, not in OpenAI's types
  fallback: {
    enabled: true,
    targets: [
      { provider: "anthropic", model: "claude-sonnet-4-6" },
      { provider: "openai",    model: "gpt-4o-mini" },
    ],
  },
  retry: { maxAttempts: 3 }, // applies to EACH attempt above
});`;

const TIMEOUT_TS = `// Bound how long the gateway waits on upstream. Two independent
// ceilings, both gateway-only (stripped before forwarding):
//   totalMs      — the whole request: primary + every fallback + every
//                  retry. Default 300_000 (5 min), clamped to 1s–600s.
//   perAttemptMs — budget for ONE provider on its own: connect + that
//                  provider's retry.maxAttempts retries + time to its
//                  response headers. (Different sense of "attempt" than
//                  retry.maxAttempts, which counts retries inside one
//                  provider.) Clamped to 1s–totalMs. With a fallback chain
//                  it defaults to 150_000 so a hanging primary can't starve
//                  the fallbacks; a lone attempt keeps the full totalMs
//                  unless you set it.
await openai.chat.completions.create({
  model: "gpt-4o", // primary
  messages: [{ role: "user", content: "Summarize this incident report." }],
  // @ts-expect-error gateway-only fields, not in OpenAI's types
  fallback: {
    enabled: true,
    targets: [{ provider: "anthropic", model: "claude-sonnet-4-6" }],
  },
  // Give each provider 90s; cap the whole chain at 240s.
  timeout: { perAttemptMs: 90_000, totalMs: 240_000 },
});`;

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
const RESPONSES_TS = `// The Responses API is OpenAI's newer stateful primitive. Point the
// same client at AI Gate's base URL — only OpenAI models are accepted
// on this route (Claude models return 400 unsupported_provider).
const response = await openai.responses.create({
  model: "gpt-4o-mini",
  input: "Write a haiku about the ocean.",
});

console.log(response.output_text);`;

const RESPONSES_STREAM_TS = `const stream = await openai.responses.create({
  model: "gpt-4o-mini",
  input: "Tell me a short story.",
  stream: true,
});

for await (const event of stream) {
  if (event.type === "response.output_text.delta") {
    process.stdout.write(event.delta);
  }
}
// Token usage is logged automatically from the terminal
// response.completed event — no stream_options flag needed.`;

const RESPONSES_PY = `response = client.responses.create(
    model="gpt-4o-mini",
    input="Write a haiku about the ocean.",
)

print(response.output_text)`;

// Models API (OpenAI-only)
const MODELS_TS = `// List the OpenAI models your stored key can access. The gateway
// forwards your org's OpenAI key to OpenAI and returns the list
// verbatim — which also confirms the stored key still works.
const models = await openai.models.list();

for (const model of models.data) {
  console.log(model.id);
}`;

const MODELS_PY = `models = client.models.list()

for model in models.data:
    print(model.id)`;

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

  const group = DOC_PAGES.find((p) => p.id === id)?.group;

  return (
    <section id={id} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 border-b border-border pb-6">
        {group ? (
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-strong">
            {group}
          </span>
        ) : null}
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem]">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-6">{children}</div>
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
    <nav className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-6 sm:grid-cols-2">
      {prev ? (
        <a
          href={`#${prev.id}`}
          className="group flex flex-col gap-1 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:border-brand/50 hover:bg-accent/40"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            <ArrowLeft className="size-3" />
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
          className="group flex flex-col items-end gap-1 rounded-lg border border-border bg-card px-4 py-3 text-right transition-colors hover:border-brand/50 hover:bg-accent/40 sm:col-start-2"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Next
            <ArrowRight className="size-3" />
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
    <div className="flex gap-4">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-white text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
        {n}
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
          {title}
        </h3>
        <div className="text-sm text-zinc-600 dark:text-zinc-400">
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
    <div className="grid gap-1 rounded-md border border-zinc-200 px-4 py-3 dark:border-zinc-800">
      <div className="flex items-center gap-2">
        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
          {status}
        </span>
        <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
          {type}
        </span>
      </div>
      <p className="text-sm text-black dark:text-zinc-50">{meaning}</p>
      <p className="text-xs text-zinc-600 dark:text-zinc-400">{fix}</p>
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
  const styles =
    tone === "warning"
      ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
      : "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200";
  return (
    <div className={`flex flex-col gap-1 rounded-md border px-4 py-3 text-xs ${styles}`}>
      {title ? <p className="font-medium">{title}</p> : null}
      <div className="leading-relaxed">{children}</div>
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
    <li className="flex flex-col gap-0.5 rounded-md border border-zinc-200 px-4 py-3 dark:border-zinc-800">
      <span className="text-sm font-semibold text-black dark:text-zinc-50">
        {title}
      </span>
      <span className="text-xs text-zinc-600 dark:text-zinc-400">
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
    <div className="flex items-center justify-between gap-4 rounded-md border border-zinc-200 px-4 py-2.5 dark:border-zinc-800">
      <div className="flex min-w-0 items-center gap-3">
        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
          {method}
        </span>
        <code className="truncate font-mono text-xs text-black dark:text-zinc-50">
          {path}
        </code>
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

export function DocsView() {
  // Active page is driven by the URL hash so deep-links, the browser back
  // button, sidebar clicks, and in-content cross-links all share one path.
  const [active, setActive] = useState<string>(DEFAULT_PAGE);

  useEffect(() => {
    const sync = () => {
      const id = window.location.hash.slice(1);
      if (PAGE_IDS.has(id)) {
        setActive(id);
        // Reset scroll so each topic starts at the top, like a real page nav.
        window.scrollTo({ top: 0 });
      } else if (!window.location.hash) {
        setActive(DEFAULT_PAGE);
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  return (
    <ActivePageContext.Provider value={active}>
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-10 px-6 py-8 sm:px-8">
        {/* ── Left navigation ── */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pb-8">
            <DocsNav active={active} />
          </div>
        </aside>

        {/* ── Single-topic content ── */}
        <main className="flex w-full min-w-0 max-w-3xl flex-1 flex-col gap-8">
          {/* Mobile dropdown nav */}
          <DocsMobileNav active={active} />

          {/* Intro lead — only on the first page */}
          {active === DEFAULT_PAGE ? (
            <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
              AI Gate is a drop-in proxy for OpenAI&apos;s{" "}
              <code className="font-mono text-sm">chat/completions</code> and{" "}
              <code className="font-mono text-sm">responses</code> endpoints.
              Point the official OpenAI SDK at AI Gate&apos;s base URL and you
              get bring-your-own-key, organization-scoped access, request
              logging, and per-call cost tracking &mdash; without changing the
              rest of your code.
            </p>
          ) : null}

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
            .
          </li>
          <li>
            Create a gateway API key under{" "}
            <Link
              href="/dashboard/api-keys"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              API Keys
            </Link>
            . Copy the <code className="font-mono">ag_live_&hellip;</code>{" "}
            value &mdash; it&apos;s shown once.
          </li>
          <li>Install the SDK, point its base URL at AI Gate, and call it.</li>
        </ol>
        <CodeBlock language="bash" code={"npm install openai"} />
        <CodeBlock language="typescript" code={CONFIG_TS} />
        <CodeBlock language="typescript" code={CHAT_TS} />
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
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="install"
        title="Install the SDK"
        description="AI Gate speaks the OpenAI API natively. Any official OpenAI SDK works as-is."
      >
        <CodeBlock language="bash" code={"npm install openai"} />
        <CodeBlock language="bash" code={"pip install openai"} />
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="configure"
        title="Configure your client"
        description="Two lines change in your existing OpenAI setup: baseURL and apiKey."
      >
        <CodeBlock language="typescript" code={CONFIG_TS} />
        <CodeBlock language="python" code={CONFIG_PY} />
        <Callout tone="info">
          Store the gateway key in your environment as{" "}
          <code className="font-mono">AI_GATE_API_KEY</code> and never ship it
          to a browser bundle &mdash; treat it the same as a raw OpenAI key.
          Replace <code className="font-mono">localhost:5000</code> with your
          deployed gateway URL in staging and production.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="first-chat"
        title="Your first chat completion"
        description="A non-streaming request returns the same response shape as calling OpenAI directly — message content, finish_reason, usage."
      >
        <CodeBlock language="typescript" code={CHAT_TS} />
        <Callout tone="info">
          AI Gate proxies{" "}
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
          404 until those routes ship. See{" "}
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
        description="Set stream: true and iterate. AI Gate streams upstream bytes through verbatim, so first-token latency matches OpenAI."
      >
        <CodeBlock language="typescript" code={STREAM_TS} />
        <Callout tone="info" title="Token usage is captured automatically">
          AI Gate sets{" "}
          <code className="font-mono">stream_options.include_usage: true</code>{" "}
          for you when it isn&apos;t already set, then reads the final SSE
          chunk to log token counts. You don&apos;t have to set the flag, and
          your <code className="font-mono">for await</code> loop sees the
          same chunk shape it always has.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="providers"
        title="OpenAI & Anthropic"
        description="The same OpenAI SDK call can target either provider — the gateway routes by model name and translates the request, response, and streaming SSE format on the fly. Everything above is identical for both; only the provider-specific details below differ. Pick a tab for the provider you're calling."
      >
        <Tabs defaultValue="openai">
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="openai">OpenAI</TabsTrigger>
            <TabsTrigger value="anthropic">Anthropic</TabsTrigger>
          </TabsList>

          {/* ---- OpenAI ------------------------------------------------- */}
          <TabsContent value="openai" className="flex flex-col gap-10 pt-2">
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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
              <CodeBlock language="typescript" code={ROUTING_OPENAI_TS} />
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
                Forward organization &amp; project headers
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                If you scope your OpenAI usage by org/project, set the headers
                on the SDK request &mdash; AI Gate forwards them to OpenAI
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
              <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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

            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
                Supported models &amp; pricing
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Any chat model OpenAI accepts is proxied. The models below have
                authoritative price entries used to compute{" "}
                <code className="font-mono">cost_usd</code> on every log row;
                others are accepted but logged with NULL cost until pricing is
                added.
              </p>
              <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left">
                  <thead className="bg-zinc-50 dark:bg-zinc-950">
                    <tr>
                      <th className="py-2 pl-4 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Model
                      </th>
                      <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Input / 1K
                      </th>
                      <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Output / 1K
                      </th>
                      <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Cached / 1K
                      </th>
                    </tr>
                  </thead>
                  <tbody className="pl-4">
                    <PriceRow model="gpt-5.5" input="$0.005" output="$0.030" cached="$0.0005" />
                    <PriceRow model="gpt-5.5-pro" input="$0.030" output="$0.180" />
                    <PriceRow model="gpt-5.4" input="$0.0025" output="$0.015" cached="$0.00025" />
                    <PriceRow model="gpt-5.4-mini" input="$0.00075" output="$0.0045" cached="$0.000075" />
                    <PriceRow model="gpt-5.4-nano" input="$0.0002" output="$0.00125" cached="$0.00002" />
                    <PriceRow model="gpt-4.1" input="$0.002" output="$0.008" cached="$0.0005" />
                    <PriceRow model="gpt-4.1-mini" input="$0.0002" output="$0.0008" cached="$0.0001" />
                    <PriceRow model="gpt-4.1-nano" input="$0.00005" output="$0.0002" cached="$0.000025" />
                    <PriceRow model="gpt-4o" input="$0.0025" output="$0.010" cached="$0.00125" />
                    <PriceRow model="gpt-4o-mini" input="$0.00015" output="$0.0006" cached="$0.000075" />
                    <PriceRow model="o1" input="$0.015" output="$0.060" cached="$0.0075" />
                    <PriceRow model="o1-pro" input="$0.150" output="$0.600" cached="$0.075" />
                    <PriceRow model="o3" input="$0.002" output="$0.008" cached="$0.0005" />
                    <PriceRow model="o3-mini" input="$0.0011" output="$0.0044" cached="$0.00055" />
                    <PriceRow model="o4-mini" input="$0.0011" output="$0.0044" cached="$0.000275" />
                  </tbody>
                </table>
              </div>
              <Callout tone="info">
                Legacy <code className="font-mono">gpt-4</code>,{" "}
                <code className="font-mono">gpt-4-turbo</code>, and{" "}
                <code className="font-mono">gpt-3.5-turbo</code> are also priced
                (no prompt-cache discount). Costs are rounded to six decimals;
                unknown models are accepted but log a warning and store{" "}
                <code className="font-mono">cost_usd = NULL</code>.
              </Callout>
            </div>
          </TabsContent>

          {/* ---- Anthropic ---------------------------------------------- */}
          <TabsContent value="anthropic" className="flex flex-col gap-10 pt-2">
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
                Route to Anthropic
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                A model name starting with <code className="font-mono">claude-</code>{" "}
                auto-routes to Anthropic and is translated to the Messages API.
                Your client code stays the OpenAI SDK.
              </p>
              <CodeBlock language="typescript" code={ROUTING_ANTHROPIC_AUTO_TS} />

              <h4 className="mt-2 text-sm font-semibold text-black dark:text-zinc-50">
                Force the route with a namespaced model id
              </h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Prefix the model with <code className="font-mono">anthropic/</code>{" "}
                to bypass auto-routing when a custom or ambiguous model name
                doesn&apos;t match the routing regex. The prefix is stripped
                before the request reaches the upstream.
              </p>
              <CodeBlock language="typescript" code={ROUTING_NAMESPACED_TS} />

              <h4 className="mt-2 text-sm font-semibold text-black dark:text-zinc-50">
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
                <code className="font-mono">max_tokens</code>) is dropped.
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
              <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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

            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
                Supported models &amp; pricing
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                The Claude models below have authoritative price entries used to
                compute <code className="font-mono">cost_usd</code> on every log
                row; others are accepted but logged with NULL cost until pricing
                is added.
              </p>
              <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left">
                  <thead className="bg-zinc-50 dark:bg-zinc-950">
                    <tr>
                      <th className="py-2 pl-4 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Model
                      </th>
                      <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Input / 1K
                      </th>
                      <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Output / 1K
                      </th>
                      <th className="py-2 pr-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Cache read / 1K
                      </th>
                    </tr>
                  </thead>
                  <tbody className="pl-4">
                    <PriceRow model="claude-opus-4-7" input="$0.015" output="$0.075" cached="$0.0015" />
                    <PriceRow model="claude-opus-4-6" input="$0.015" output="$0.075" cached="$0.0015" />
                    <PriceRow model="claude-opus-4-5" input="$0.015" output="$0.075" cached="$0.0015" />
                    <PriceRow model="claude-sonnet-4-6" input="$0.003" output="$0.015" cached="$0.0003" />
                    <PriceRow model="claude-sonnet-4-5" input="$0.003" output="$0.015" cached="$0.0003" />
                    <PriceRow model="claude-haiku-4-5" input="$0.001" output="$0.005" cached="$0.0001" />
                    <PriceRow model="claude-3-7-sonnet-latest" input="$0.003" output="$0.015" cached="$0.0003" />
                    <PriceRow model="claude-3-5-sonnet-latest" input="$0.003" output="$0.015" cached="$0.0003" />
                    <PriceRow model="claude-3-5-haiku-latest" input="$0.0008" output="$0.004" cached="$0.00008" />
                    <PriceRow model="claude-3-opus-latest" input="$0.015" output="$0.075" cached="$0.0015" />
                    <PriceRow model="claude-3-haiku-20240307" input="$0.00025" output="$0.00125" cached="$0.00003" />
                  </tbody>
                </table>
              </div>
              <Callout tone="info">
                Anthropic billing semantics differ from OpenAI: cache{" "}
                <em>reads</em> are billed separately from{" "}
                <code className="font-mono">input_tokens</code> (not subtracted
                from it), and cache <em>creation</em> tokens carry a premium that
                isn&apos;t tracked here yet &mdash; so cache-warm requests
                undercount by the write premium.
              </Callout>
            </div>
          </TabsContent>
        </Tabs>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="reliability"
        title="Reliability: retry, fallback & timeout"
        description="Three gateway-only request fields harden a call against transient upstream failures. retry tunes how aggressively a single provider is retried; fallback transparently fails over to other providers; timeout bounds how long the gateway waits — per attempt and for the whole request. All three are stripped from the body before it reaches any upstream — providers never see them."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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
            (or omitted) falls back to the default of{" "}
            <code className="font-mono">3</code>.
          </p>
          <CodeBlock language="typescript" code={RETRY_TS} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="mt-2 text-sm font-semibold text-black dark:text-zinc-50">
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
          <CodeBlock language="typescript" code={FALLBACK_TS} />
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
          <h3 className="mt-2 text-sm font-semibold text-black dark:text-zinc-50">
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
          <CodeBlock language="typescript" code={TIMEOUT_TS} />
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
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
            Request logging
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Circuit breaker events are fully visible in{" "}
            <Link
              href="/dashboard/request-logs"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              request logs
            </Link>
            . When a provider is skipped because its circuit is open, the log
            row shows:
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
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Request logs also capture retry count, retry history, fallback
            events, provider failovers, final provider used, request latency,
            and token usage and cost — providing complete visibility into how
            the gateway handled failures and recovery.
          </p>
        </div>

        {/* Reference table */}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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
        id="metadata"
        title="Tag requests with metadata"
        description="Add arbitrary string tags to a request and they'll show up on the corresponding request log row for filtering and cost attribution."
      >
        <CodeBlock language="typescript" code={METADATA_TS} />
        <Callout tone="warning" title="Limits enforced silently">
          Up to <span className="font-medium">16 keys</span> per request. Keys
          must be ≤ 64 chars, values ≤ 512 chars (longer values are
          truncated). Non-string primitives are coerced to strings; objects,
          arrays, and <code className="font-mono">null</code> are dropped.
          Extra pairs beyond the 16th are dropped silently &mdash; the
          request itself is not rejected.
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
            OpenAI: subset of <code className="font-mono">input_tokens</code>{" "}
            from <code className="font-mono">prompt_tokens_details.cached_tokens</code>.
            Anthropic: separate <code className="font-mono">cache_read_input_tokens</code>{" "}
            count (additive, not a subset).
          </FeatureItem>
          <FeatureItem title="reasoning_tokens">
            For o-series / GPT-5 reasoning. Already included in{" "}
            <code className="font-mono">output_tokens</code>; surfaced
            separately so you can audit hidden &ldquo;thinking&rdquo; spend.
          </FeatureItem>
          <FeatureItem title="cost_usd">
            Computed from the per-1K rates in the gateway pricing table.
            NULL for unknown models or failed requests.
          </FeatureItem>
          <FeatureItem title="latency_ms">
            Wall-clock time from the proxy receiving the request to the
            response (or stream) finishing.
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
            <code className="font-mono">invalid_request</code>, or{" "}
            <code className="font-mono">configuration</code>. NULL on success.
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
            The validated map from your request body. The primary key for
            slicing usage by feature, environment, or end user once the
            analytics view ships.
          </FeatureItem>
        </ul>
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
            <code className="font-mono">&#123; stream: true, body: &quot;&lt;raw SSE&gt;&quot; &#125;</code>.
            Failed calls store{" "}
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
        title="Read the upstream request id and rate-limit headers"
        description="AI Gate echoes the provider's request id and rate-limit headers back to you so SDK retry logic and your own support workflows keep working — and records them so you can see throttling after the fact, too."
      >
        <CodeBlock language="typescript" code={REQUEST_ID_TS} />
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          Forwarded response headers:{" "}
          <code className="font-mono">x-request-id</code> (OpenAI) /{" "}
          <code className="font-mono">request-id</code> (Anthropic),{" "}
          <code className="font-mono">retry-after</code>, and the full set of
          OpenAI <code className="font-mono">x-ratelimit-*</code> and Anthropic{" "}
          <code className="font-mono">anthropic-ratelimit-*</code> headers
          (limit/remaining/reset for requests and tokens).
        </p>
        <Callout tone="info" title="Also recorded, not just forwarded">
          AI Gate is rate-limit aware: it doesn&apos;t enforce or replicate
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
        id="vision"
        title="Vision"
        description="Pass image_url parts as you would with OpenAI directly. Base64 data URLs work too."
      >
        <CodeBlock language="typescript" code={VISION_TS} />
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
        description="Function/tool calling works verbatim — the gateway forwards your tools array and the model's tool_calls response unchanged."
      >
        <CodeBlock language="typescript" code={TOOLS_TS} />
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="structured"
        title="Structured outputs & JSON mode"
        description="response_format and parse() helpers (including zodResponseFormat) pass through unchanged."
      >
        <CodeBlock language="typescript" code={JSON_TS} />
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          Plain JSON mode (<code className="font-mono">response_format: &#123; type: &quot;json_object&quot; &#125;</code>),
          tool-augmented JSON, and the full structured-outputs schema flow
          all work the same way they do against OpenAI directly.
        </p>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="responses"
        title="Responses API"
        description="AI Gate also fronts OpenAI's Responses API at POST /v1/responses. Use the same client — call openai.responses.create() instead of chat.completions.create(). This route is OpenAI-only: it's a pure passthrough with no translation, so your Responses SDK sees OpenAI's native shape unchanged."
      >
        <CodeBlock language="typescript" code={RESPONSES_TS} />
        <CodeBlock language="python" code={RESPONSES_PY} />

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
            Streaming
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Set <code className="font-mono">stream: true</code> and iterate the
            typed event stream. AI Gate forwards OpenAI&apos;s SSE bytes
            verbatim, so first-token latency matches calling OpenAI directly.
          </p>
          <CodeBlock language="typescript" code={RESPONSES_STREAM_TS} />
          <Callout tone="info" title="Usage is captured without a flag">
            Unlike <code className="font-mono">chat/completions</code> &mdash;
            where the gateway injects{" "}
            <code className="font-mono">stream_options.include_usage</code>{" "}
            &mdash; the Responses API always reports token usage on the
            terminal <code className="font-mono">response.completed</code>{" "}
            event. AI Gate reads it from there to write the log row; you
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
            <code className="font-mono">x-request-id</code> /{" "}
            <code className="font-mono">x-ratelimit-*</code> headers &mdash;
            all work exactly as they do on the chat route.
          </FeatureItem>
        </ul>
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
        <CodeBlock language="typescript" code={MODELS_TS} />
        <CodeBlock language="python" code={MODELS_PY} />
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
            not routed yet and returns 404.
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
          caller-configurable here); the same forwarded{" "}
          <code className="font-mono">x-request-id</code> /{" "}
          <code className="font-mono">x-ratelimit-*</code> headers apply as on
          the chat route.
        </Callout>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="endpoints"
        title="Endpoints"
        description="A single chat/completions route fronts every provider — pick OpenAI or Anthropic via the model name. Anything not listed as available returns 404 from the gateway."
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
        description="Errors fall into two classes. Upstream OpenAI errors are forwarded verbatim — same status code, same body. Errors originating in AI Gate use the shapes below."
      >
        <CodeBlock language="typescript" code={ERROR_HANDLING_TS} />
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
            meaning="Your organization hasn't stored an OpenAI key."
            fix="An admin needs to add one under Provider Keys."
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
            Include <code className="font-mono">feature</code>,{" "}
            <code className="font-mono">env</code>, and{" "}
            <code className="font-mono">end_user_id</code> on every call.
            It costs nothing and makes the request log usable for cost
            attribution and abuse investigation.
          </FeatureItem>
          <FeatureItem title="Let the gateway retry & fail over">
            AI Gate retries 429 and 5xx (except 501) with jittered backoff,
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
            <code className="font-mono">x-request-id</code> from the
            response. OpenAI support uses it to look up the call; AI Gate
            stores it on the request log row for the same purpose.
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
          billing month, and stores a snapshot. The result appears on the dedicated{" "}
          <Link
            href="/dashboard/forecast"
            className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
          >
            Cost Forecast
          </Link>{" "}
          page as a &ldquo;Spend forecast&rdquo; panel: projected month-end spend,
          percentage of your budget target, projected overage or headroom, and
          per-provider and per-model breakdowns. The budget target and alert
          thresholds are shared with Cost Governance — configure them on the{" "}
          <Link
            href="/dashboard/cost-governance"
            className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
          >
            Cost Governance
          </Link>{" "}
          page.
        </p>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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
          <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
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

      {active === "best-practices" ? (
        <footer className="rounded-lg border border-border bg-muted/30 px-5 py-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            When routing to OpenAI, anything{" "}
            <code className="font-mono">chat/completions</code> accepts &mdash;
            tool calling, JSON mode, vision, structured outputs, reasoning
            models, parallel tool calls, seed, logprobs &mdash; works through
            AI Gate unchanged. When routing to Anthropic, the gateway
            translates messages, tools, vision, and streaming SSE on the fly;
            OpenAI-only fields are silently dropped &mdash; see the{" "}
            <a href="#providers" className="font-medium underline underline-offset-2">
              OpenAI &amp; Anthropic
            </a>{" "}
            tabs. OpenAI&apos;s{" "}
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
      </div>
    </ActivePageContext.Provider>
  );
}
