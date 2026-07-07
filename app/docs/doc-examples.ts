export type ExampleBlock = {
  title?: string;
  description: string;
  code: string;
  language: string;
};

export type FeatureExample = {
  setup?: ExampleBlock;
  usage: ExampleBlock;
};

const CLIENT = `import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});`;

export const FEATURE_EXAMPLES: Record<string, FeatureExample> = {
  "dashboard-overview": {
    setup: {
      title: "Setup",
      description:
        "Tag API calls with metadata so dashboard filters and breakdown charts stay meaningful. Use the same keys consistently across your apps.",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Summarize this ticket." }],
  metadata: {
    env: "production",
    feature: "support-bot",
    customer_user_id: "usr_8a92c4f1",
  },
});`,
      language: "typescript",
    },
    usage: {
      title: "Usage",
      description:
        "Open Analytics, pick a date range (24h–90d), then filter by provider, model, env, or feature. The charts and KPI cards update to match your selection.",
      code: `Dashboard → Date range: Last 7 days
       → Filter provider: openai
       → Filter feature: support-bot

Review: Total cost, requests, error rate, latency, tokens`,
      language: "text",
    },
  },
  playground: {
    setup: {
      title: "Setup",
      description:
        "An admin connects provider keys and creates a gateway API key first. Members can use the Playground once keys exist.",
      code: `Dashboard → Provider Keys → Add key (OpenAI and/or Anthropic)
Dashboard → API Keys → Create key → copy ag_live_…`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Pick a model, type a prompt, and send. Use the settings panel for streaming, tools, metadata, and reliability options. Open Inspect to copy the equivalent API request.",
      code: `Dashboard → Playground
       → Model: gpt-4o-mini (or Auto)
       → Prompt: "Explain our refund policy in two sentences."
       → Send
       → Inspect → Copy code snippet`,
      language: "text",
    },
  },
  "compare-models": {
    setup: {
      title: "Setup",
      description:
        "Connect at least two provider keys so you can compare OpenAI and Anthropic models in one view.",
      code: `Dashboard → Provider Keys
  → Add OpenAI key
  → Add Anthropic key`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Select up to six models, enter one prompt, and review parallel responses with per-column cost and latency.",
      code: `Dashboard → Playground → Compare
       → Select models: gpt-4o-mini, claude-sonnet-4-6
       → Shared prompt: "Draft a product changelog entry."
       → Run comparison`,
      language: "text",
    },
  },
  "request-logs-ui": {
    setup: {
      title: "Setup",
      description:
        "Send at least one API call through the gateway. Optional: add metadata tags so you can filter logs by env or feature.",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello" }],
  metadata: { env: "staging", feature: "smoke-test" },
});`,
      language: "typescript",
    },
    usage: {
      title: "Usage",
      description:
        "Browse and filter logs in the dashboard. Click a row to open the detail sheet with tokens, cost, routing, and errors.",
      code: `Dashboard → Request Logs
       → Filter status: error
       → Filter env: staging
       → Click a row → Detail sheet`,
      language: "text",
    },
  },
  openai: {
    setup: {
      title: "Setup",
      description:
        "Store your OpenAI key under Provider Keys. Your app uses a gateway API key, not the raw sk-… key.",
      code: `Dashboard → Provider Keys → Add key
  Provider: OpenAI
  Key: sk-…`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Call chat.completions with any OpenAI model id. The gateway forwards the request unchanged to OpenAI.",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello" }],
});`,
      language: "typescript",
    },
  },
  anthropic: {
    setup: {
      title: "Setup",
      description:
        "Store your Anthropic key under Provider Keys. The gateway translates OpenAI-shaped requests to the Messages API.",
      code: `Dashboard → Provider Keys → Add key
  Provider: Anthropic
  Key: sk-ant-…`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Use the OpenAI SDK with a claude-* model name. Optional: pass Anthropic-specific fields via provider_options.",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "claude-sonnet-4-6",
  messages: [{ role: "user", content: "Summarize this document." }],
  provider_options: {
    anthropic: {
      thinking: { type: "enabled", budget_tokens: 4000 },
    },
  },
} as Parameters<typeof openai.chat.completions.create>[0]);`,
      language: "typescript",
    },
  },
  reliability: {
    setup: {
      title: "Setup",
      description:
        "Connect keys for every provider you list in fallback targets. Reliability fields are optional and per request.",
      code: `Dashboard → Provider Keys
  → OpenAI key connected
  → Anthropic key connected`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Add retry, fallback, and timeout to the request body. The gateway strips these fields before forwarding to any provider.",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "gpt-4o",
  messages: [{ role: "user", content: "Summarize this incident report." }],
  retry: { maxAttempts: 4 },
  fallback: {
    enabled: true,
    targets: [{ provider: "anthropic", model: "claude-sonnet-4-6" }],
  },
  timeout: { perAttemptMs: 90_000, totalMs: 240_000 },
} as Parameters<typeof openai.chat.completions.create>[0]);`,
      language: "typescript",
    },
  },
  "circuit-breaker": {
    setup: {
      title: "Setup",
      description:
        "The circuit breaker runs automatically. Configure fallback targets on requests so traffic can move to a healthy provider during outages.",
      code: `${CLIENT}

const fallback = {
  enabled: true,
  targets: [{ provider: "anthropic", model: "claude-haiku-4-5" }],
};`,
      language: "typescript",
    },
    usage: {
      title: "Usage",
      description:
        "Send requests as usual. When a provider is marked unhealthy for five minutes, the gateway skips it if a fallback is configured. Check request logs for error_type circuit_open.",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello" }],
  fallback: {
    enabled: true,
    targets: [{ provider: "anthropic", model: "claude-haiku-4-5" }],
  },
} as Parameters<typeof openai.chat.completions.create>[0]);`,
      language: "typescript",
    },
  },
  "auto-routing": {
    setup: {
      title: "Setup",
      description:
        "Create one Feature Routing Policy per feature in the dashboard (plus a default policy), then send model: \"auto\" with a metadata.feature tag. Optionally pin a policy to one model to always force it, skipping goal ranking and preferences.",
      code: `Dashboard → Intelligent Routing → New policy
  Feature: chat
  Goal: balanced · Required: tool calling · Preferred: OpenAI
  (the default policy applies when no feature matches)

  Optional — Pinned model: gpt-5.5
  (when set, always routes here if the provider key is connected;
   skips capabilities, preferences, and goal ranking)`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "The gateway loads the policy for your metadata.feature (or the default policy) and resolves auto to a concrete model. The decision is recorded on the request log.",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "auto",
  messages: [{ role: "user", content: "Refactor this function." }],
  metadata: { feature: "code_assistant" },
} as Parameters<typeof openai.chat.completions.create>[0]);`,
      language: "typescript",
    },
  },
  guardrails: {
    setup: {
      title: "Setup",
      description:
        "An admin enables guardrails in the dashboard and sets an action per control. No fields are added to API requests.",
      code: `Dashboard → Guardrails
  → Enable guardrails: ON
  → PII detection: Block (email, phone)
  → Prompt injection: Block
  → Content moderation: Block (threshold 0.5)
  → Custom regex rule: "Employee ID" /EMP-\\d{6}/ → Mask
  → Save guardrails`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Send normal API requests. When a guardrail blocks a call, the gateway returns an error before reaching the provider. Violations appear under Guardrails → Recent violations.",
      code: `${CLIENT}

try {
  await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "Contact me at jane@acme.com" }],
  });
} catch (err) {
  console.error(err);
}`,
      language: "typescript",
    },
  },
  hallucination: {
    setup: {
      title: "Setup",
      description:
        "An admin enables hallucination detection and chooses a sampling rate. No fields are added to API requests — evaluation is automatic and asynchronous.",
      code: `Dashboard → Hallucination Detection
  → Enable detection: ON
  → Sampling rate: 10% (or any 1–100%)
  → Save settings`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Send normal API requests. Sampled successful responses are judged in the background, then appear under Hallucination Detection → Recent evaluations with a confidence score, risk level, and explanation. Click a row to see the request and response (when payload logging is enabled).",
      code: `${CLIENT}

// Nothing special to send — just make normal calls.
await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Who won the 2019 Nobel Prize in Physics?" }],
});

// A sampled call is later scored, e.g.:
//   Confidence: 82/100 · Risk: Low
//   "Names the correct laureates; well-grounded."`,
      language: "typescript",
    },
  },
  "cost-governance": {
    setup: {
      title: "Setup",
      description:
        "An admin enables a monthly budget, sets a USD limit, picks an enforcement policy, and saves alert thresholds.",
      code: `Dashboard → Cost Governance
  → Enable budget: ON
  → Monthly limit: 500 USD
  → Policy: Notify Only (or Hard Stop / Fallback Model)
  → Alert thresholds: 80, 90, 100
  → Save budget settings`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Send API requests as usual. When Hard Stop is active and you are over budget, new requests return budget_exceeded. Monitor spend on the Cost Governance page and Dashboard widget.",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello" }],
});`,
      language: "typescript",
    },
  },
  "cost-forecast": {
    setup: {
      title: "Setup",
      description:
        "Enable Cost Governance with a monthly limit so the forecast can compare projected spend against your target.",
      code: `Dashboard → Cost Governance
  → Enable budget: ON
  → Monthly limit: 500 USD`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Open Cost Governance and read the Spend forecast panel. It refreshes once per day. Use live budget status for current spend, not the forecast.",
      code: `Dashboard → Cost Governance → Spend forecast
  → Projected month-end spend
  → Confidence: High / Medium / Low
  → Breakdown by provider and model`,
      language: "text",
    },
  },
  "what-if": {
    setup: {
      title: "Setup",
      description:
        "The calculator groups traffic by feature, so tag your requests with a metadata.feature label. Requests without it won't appear in the feature picker.",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "gpt-5",
  messages: [{ role: "user", content: "Summarize this ticket…" }],
  // @ts-expect-error — gateway passthrough metadata
  metadata: { feature: "chat" },
});`,
      language: "typescript",
    },
    usage: {
      title: "Usage",
      description:
        "Open the What-if calculator tab in Cost Governance and choose a range, feature, current model, and target model. It reprices your logged traffic at the target's rates — no code or live-traffic changes.",
      code: `Dashboard → Cost Governance → What-if calculator
  → Range: This month
  → Feature: chat
  → Current model: gpt-5
  → Switch to: gpt-4.1-mini
  → Result: Actual $3,752 · Projected $511 · Savings $3,241`,
      language: "text",
    },
  },
  responses: {
    setup: {
      title: "Setup",
      description:
        "Store an OpenAI provider key. The Responses API is OpenAI-only and uses the same gateway base URL and API key as chat completions.",
      code: `Dashboard → Provider Keys → Add OpenAI key`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Call openai.responses.create instead of chat.completions.create. Poll GET /v1/responses/{id} for background jobs.",
      code: `${CLIENT}

const response = await openai.responses.create({
  model: "gpt-4o-mini",
  input: "Write a haiku about the ocean.",
});

console.log(response.output_text);`,
      language: "typescript",
    },
  },
  metadata: {
    setup: {
      title: "Setup",
      description:
        "No dashboard setup required. The gateway persists five supported keys — env, feature, customer_user_id, prompt_name, and prompt_version — and uses them consistently across apps. prompt_name and prompt_version are platform-only Prompt Analytics tags: stored on the request log but stripped from the body before forwarding, so they never reach the provider.",
      code: `Supported keys (persisted & filterable):
  env               → production | staging | local
  feature           → support-bot | summarizer
  customer_user_id  → your app's stable user id
                      (DB id, UUID, Clerk/Auth0/Firebase id —
                       not a name or email)
  prompt_name       → Customer Support Bot   (free text, may contain spaces)
  prompt_version    → v2                      (short version string)`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Add a metadata object to any chat completion. You can send any keys — only env, feature, customer_user_id, prompt_name, and prompt_version are stored; the rest are ignored. Keys ≤ 64 chars, values ≤ 512 chars (longer values truncated).",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hi" }],
  metadata: {
    env: "production",
    feature: "support-bot",
    customer_user_id: "usr_8a92c4f1",
    prompt_name: "Customer Support Bot", // Prompt Analytics tag
    prompt_version: "v2",                // Prompt Analytics tag
    tenant: "acme", // accepted, but not stored
  },
});`,
      language: "typescript",
    },
  },
  "log-fields": {
    setup: {
      title: "Setup",
      description:
        "Send API traffic through the gateway. Each proxied call automatically writes one request log row.",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello" }],
});`,
      language: "typescript",
    },
    usage: {
      title: "Usage",
      description:
        "Open Request Logs and click a row. The detail sheet shows tokens, cost_usd, latency, routing, rate limits, and errors.",
      code: `Dashboard → Request Logs → Click a row

Fields include:
  provider, model, status
  input_tokens, output_tokens, cost_usd
  latency_ms, routing_reason
  rate_limit snapshot`,
      language: "text",
    },
  },
  "cost-calculation": {
    setup: {
      title: "Setup",
      description:
        "No setup required. The gateway computes cost from token counts and its pricing table on every successful call.",
      code: `${CLIENT}

const openai = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});`,
      language: "typescript",
    },
    usage: {
      title: "Usage",
      description:
        "Read cost_usd from the usage object on non-streaming responses. For streams, read the gateway_metadata SSE event after the stream ends.",
      code: `${CLIENT}

const completion = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello!" }],
});

const usage = completion.usage as typeof completion.usage & {
  cost_usd?: number | null;
};
console.log(usage?.cost_usd ?? null);
console.log(usage?.total_tokens);`,
      language: "typescript",
    },
  },
  "payload-logging": {
    setup: {
      title: "Setup",
      description:
        "An admin enables payload logging under Organization settings. Changes apply within about a minute.",
      code: `Dashboard → Settings → Organization
  → Request & response payload logging: ON`,
      language: "text",
    },
    usage: {
      title: "Usage",
      description:
        "Send API requests as usual. When enabled, open Request Logs, click a row, and view the Payload tab for full request and response bodies.",
      code: `${CLIENT}

await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "What is our SLA?" }],
});`,
      language: "typescript",
    },
  },
  "request-id": {
    setup: {
      title: "Setup",
      description:
        "Use the SDK's withResponse() helper or read headers from the raw HTTP response after a call.",
      code: `${CLIENT}`,
      language: "typescript",
    },
    usage: {
      title: "Usage",
      description:
        "Save x-gateway-request-id for Axion support and x-request-id when escalating with OpenAI or Anthropic.",
      code: `${CLIENT}

const { data, response } = await openai.chat.completions
  .create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "Hi" }],
  })
  .withResponse();

console.log(response.headers.get("x-gateway-request-id"));
console.log(response.headers.get("x-request-id"));
console.log(response.headers.get("x-ratelimit-remaining-tokens"));`,
      language: "typescript",
    },
  },

  quickstart: {
    setup: {
      description:
        "An admin adds provider keys and creates a gateway API key in the dashboard before your app can call the gateway.",
      code: `Dashboard → Provider Keys → Add key
Dashboard → API Keys → Create key → copy ag_live_…`,
      language: "text",
    },
    usage: {
      description:
        "Install the OpenAI SDK, point it at your Axion URL, and send a chat completion.",
      code: `npm install openai

import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: "http://localhost:5000/openai/v1",
  apiKey: process.env.AI_GATE_API_KEY,
});

const completion = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello, world!" }],
});`,
      language: "typescript",
    },
  },
  setup: {
    setup: {
      description:
        "Confirm your organization is selected, then connect provider credentials.",
      code: `Sign in → select organization in sidebar
Dashboard → Provider Keys → Add key`,
      language: "text",
    },
    usage: {
      description:
        "Create a named gateway key and copy it immediately — it is only shown once.",
      code: `Dashboard → API Keys → Create key
  Name: production
  Copy: ag_live_…`,
      language: "text",
    },
  },
  install: {
    usage: {
      description:
        "Install the official OpenAI package for your language. No gateway-specific SDK is required.",
      code: `npm install openai

pip install openai`,
      language: "bash",
    },
  },
  configure: {
    setup: {
      description:
        "Store your gateway API key in an environment variable on the server.",
      code: `AI_GATE_API_KEY=ag_live_…
AI_GATE_API_URL=http://localhost:5000/openai/v1`,
      language: "bash",
    },
    usage: {
      description:
        "Pass your Axion URL and API key when constructing the OpenAI client.",
      code: `import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});`,
      language: "typescript",
    },
  },
  "first-chat": {
    setup: {
      description: "Configure the OpenAI client to use the gateway base URL and API key.",
      code: `import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});`,
      language: "typescript",
    },
    usage: {
      description:
        "Send a chat completion. The response includes message content, usage, and cost_usd on the usage object.",
      code: `const completion = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello, world!" }],
});

console.log(completion.choices[0].message.content);`,
      language: "typescript",
    },
  },
  streaming: {
    setup: {
      description: "Use the same gateway client as non-streaming requests.",
      code: `import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});`,
      language: "typescript",
    },
    usage: {
      description:
        "Set stream: true and iterate chunks. Token usage is captured automatically from the final SSE chunk.",
      code: `const stream = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Tell me a short story." }],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}`,
      language: "typescript",
    },
  },
  vision: {
    setup: {
      description:
        "Use a vision-capable model (gpt-4o, claude-sonnet, etc.) and encode images as URLs or base64 data URLs.",
      code: `import fs from "node:fs";

const image = fs.readFileSync("./diagram.png").toString("base64");`,
      language: "typescript",
    },
    usage: {
      description:
        "Include image_url parts in the message content array alongside text.",
      code: `await openai.chat.completions.create({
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
});`,
      language: "typescript",
    },
  },
  tools: {
    setup: {
      description: "Define tools with a function name, description, and JSON schema parameters.",
      code: `const tools = [{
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
}];`,
      language: "typescript",
    },
    usage: {
      description:
        "Pass tools on the request. When the model returns tool_calls, run your function and continue the conversation with a tool message.",
      code: `const completion = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "What's the weather in Tokyo?" }],
  tools,
});

const call = completion.choices[0].message.tool_calls?.[0];
console.log(call?.function.name, call?.function.arguments);`,
      language: "typescript",
    },
  },
  structured: {
    setup: {
      description: "Define a Zod schema or JSON schema for the shape you expect back.",
      code: `import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

const Recipe = z.object({
  title: z.string(),
  ingredients: z.array(z.string()),
  steps: z.array(z.string()),
});`,
      language: "typescript",
    },
    usage: {
      description:
        "Use chat.completions.parse with zodResponseFormat for typed structured output.",
      code: `const completion = await openai.chat.completions.parse({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Give me a recipe for ramen." }],
  response_format: zodResponseFormat(Recipe, "recipe"),
});

const recipe = completion.choices[0].message.parsed;`,
      language: "typescript",
    },
  },
  models: {
    setup: {
      description: "Store an OpenAI key under Provider Keys.",
      code: `Dashboard → Provider Keys → Add OpenAI key`,
      language: "text",
    },
    usage: {
      description:
        "Call models.list against the gateway. A successful response confirms your key works.",
      code: `const models = await openai.models.list();

for (const model of models.data) {
  console.log(model.id);
}`,
      language: "typescript",
    },
  },
  "roles-and-access": {
    setup: {
      description:
        "The organization creator becomes the first admin. Admins invite additional members from Team.",
      code: `Dashboard → Team → Invite user
  Email: colleague@company.com
  Role: Member or Admin`,
      language: "text",
    },
    usage: {
      description:
        "Members use Playground, Request Logs, and Dashboard. Admins additionally manage keys, guardrails, budgets, and team settings.",
      code: `Member can access:
  Dashboard, Playground, Request Logs, Docs, Account

Admin can additionally access:
  Provider Keys, API Keys, Intelligent Routing,
  Guardrails, Cost Governance, Team, Settings`,
      language: "text",
    },
  },
  team: {
    setup: {
      description: "You must be an admin to manage team membership.",
      code: `Dashboard → Team`,
      language: "text",
    },
    usage: {
      description:
        "Invite by email, assign a role, and revoke pending invites or change roles as needed.",
      code: `Dashboard → Team
  → Invite: email + role → Send
  → Pending: Revoke invite
  → Members: Change role or Remove`,
      language: "text",
    },
  },
  account: {
    setup: {
      description: "Open your personal account settings from the sidebar user menu.",
      code: `Sidebar → Account`,
      language: "text",
    },
    usage: {
      description:
        "Update profile, email, or password. Account settings are separate from organization configuration.",
      code: `Dashboard → Account
  → Profile: name, username, image
  → Email: view linked addresses
  → Password: change or set password`,
      language: "text",
    },
  },
  endpoints: {
    setup: {
      description:
        "Use your gateway base URL and API key. Supported routes mirror OpenAI's /v1 paths under the gateway host.",
      code: `Base URL: http://localhost:5000/openai/v1
Auth header: Authorization: Bearer ag_live_…`,
      language: "text",
    },
    usage: {
      description:
        "Call supported endpoints with the OpenAI SDK or curl. Unsupported routes return HTTP 501.",
      code: `POST /v1/chat/completions
POST /v1/responses
GET  /v1/models
GET  /v1/responses/{id}
DELETE /v1/responses/{id}`,
      language: "text",
    },
  },
  errors: {
    setup: {
      description:
        "Import OpenAI and wrap gateway calls in try/catch so you can read status, code, and message from APIError.",
      code: `import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});`,
      language: "typescript",
    },
    usage: {
      description:
        "Log err.status and err.code. Save x-gateway-request-id from the response headers when contacting support.",
      code: `try {
  await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "Hi" }],
  });
} catch (err) {
  if (err instanceof OpenAI.APIError) {
    console.error(err.status, err.code, err.message);
  }
  throw err;
}`,
      language: "typescript",
    },
  },
  "best-practices": {
    setup: {
      description:
        "Keep gateway keys on the server only. Tag requests with metadata for filtering in Dashboard and Request Logs.",
      code: `AI_GATE_API_KEY=ag_live_…
AI_GATE_API_URL=http://localhost:5000/openai/v1

metadata keys: env, feature, customer_user_id,
              prompt_name, prompt_version`,
      language: "text",
    },
    usage: {
      description:
        "Use retry and fallback for production traffic. Read cost_usd from responses and monitor spend in Cost Governance.",
      code: `await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Summarize this ticket." }],
  metadata: { env: "production", feature: "support-bot" },
  retry: { maxAttempts: 3 },
  fallback: {
    enabled: true,
    targets: [{ provider: "anthropic", model: "claude-haiku-4-5" }],
  },
} as Parameters<typeof openai.chat.completions.create>[0]);`,
      language: "typescript",
    },
  },
};
