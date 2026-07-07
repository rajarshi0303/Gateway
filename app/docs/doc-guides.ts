import type { FeatureGuide } from "./feature-overview";

/**
 * Overview cards (What it is / What it does / How to use) only for pages where
 * the feature needs a conceptual intro. Simple pages — setup steps, code
 * samples, and reference tables — omit an entry here and render content only.
 */
export const FEATURE_GUIDES: Record<string, FeatureGuide> = {
  "dashboard-overview": {
    what: "The Analytics page — charts and KPIs for your organization’s AI usage, cost, reliability, and performance.",
    does: [
      "Shows total cost, requests, error rate, latency, tokens, and cache hit rate.",
      "Breaks spend down by provider, model, environment, and feature tags.",
      "Surfaces rate-limit headroom and a budget summary when Cost Governance is enabled.",
    ],
    how: [
      "Open Analytics in the sidebar after signing in.",
      "Pick a date range (24h, 7d, 30d, or 90d) and optional filters (provider, model, env, feature).",
      "Tag API calls with metadata (env, feature) so filters stay useful over time.",
    ],
  },
  playground: {
    what: "An in-browser chat lab for testing models without writing code — streaming, tools, vision, and gateway settings in one place.",
    does: [
      "Sends real requests through the same gateway as production API keys.",
      "Supports multi-turn chat, model selection, auto-routing, and reliability options.",
      "Shows raw request/response bodies, gateway headers, and copy-ready code snippets.",
    ],
    how: [
      "Go to Playground in the dashboard sidebar.",
      "Choose a model (or Auto for intelligent routing), type a prompt, and send.",
      "Use the settings panel for streaming, tools, metadata tags, retries, and timeouts; open Inspect to see full request/response details.",
    ],
  },
  "compare-models": {
    what: "Run the same prompt against up to six models side by side to compare quality, speed, and cost.",
    does: [
      "Streams responses in parallel columns.",
      "Shows per-model usage, latency, time-to-first-token, and cost.",
      "Uses Chat Completions so OpenAI and Anthropic models can be compared in one view.",
    ],
    how: [
      "Open Playground → Compare (or go to /dashboard/playground/compare).",
      "Select up to six models and enter one shared prompt.",
      "Review each column’s output and metrics; use Inspect or export to save results.",
    ],
  },
  "request-logs-ui": {
    what: "The Request Logs page — a searchable history of every API call your organization made through the gateway.",
    does: [
      "Lists provider, model, status, tokens, cost, and latency per call.",
      "Supports filters, sorting, and a detail sheet with routing and error info.",
      "Shows full request/response bodies when payload logging is enabled.",
    ],
    how: [
      "Go to Request Logs in the dashboard.",
      "Filter by provider, status, model, or metadata; click a row to open the detail sheet.",
      "Use the payload tab (when enabled under Organization settings) to view prompts and completions.",
    ],
  },
  openai: {
    what: "OpenAI routing sends gpt-*, o-series, and chatgpt-* model names to your stored OpenAI key with no translation — pure passthrough.",
    does: [
      "Forwards requests and responses in native OpenAI format.",
      "Passes through org/project headers and reasoning-model fields.",
      "Logs reasoning tokens, cached input tokens, and cost_usd.",
    ],
    how: [
      "Store an OpenAI key under Provider Keys.",
      "Call chat.completions.create with any OpenAI model id (e.g. gpt-4o-mini).",
      "Optionally prefix with openai/ to force-route ambiguous model names.",
    ],
  },
  anthropic: {
    what: "Anthropic routing sends claude-* models to your stored Anthropic key. The gateway translates OpenAI-shaped requests into the Messages API.",
    does: [
      "Keeps your client on the OpenAI SDK while calling Claude.",
      "Translates messages, tools, vision, and streaming SSE both ways.",
      "Supports provider_options.anthropic for native Claude fields (thinking, cache_control, etc.).",
    ],
    how: [
      "Store an Anthropic key under Provider Keys.",
      "Call chat.completions.create with a claude-* model name.",
      "Use provider_options.anthropic for Claude-specific settings; read translation caveats below for limits.",
    ],
  },
  reliability: {
    what: "Optional per-request fields — retry, fallback, and timeout — that harden calls against slow or failing upstream providers.",
    does: [
      "Retries 429 and 5xx errors with backoff before giving up.",
      "Fails over to backup provider/model targets when the primary is exhausted.",
      "Bounds total wait time and per-attempt time so hung providers do not block forever.",
    ],
    how: [
      "Add retry: { maxAttempts: 3 } to tune retry count (1–5, default 3).",
      "Add fallback: { enabled: true, targets: [{ provider, model }, …] } for cross-provider failover (max 5 targets).",
      "Add timeout: { totalMs, perAttemptMs } to cap wait time; values are stripped before the request reaches any provider.",
    ],
  },
  "circuit-breaker": {
    what: "An automatic health check that temporarily stops sending traffic to a provider that is returning repeated server errors or timeouts.",
    does: [
      "Opens a 5-minute circuit after qualifying failures (5xx, timeout, network).",
      "Skips unhealthy providers immediately when a fallback chain is configured.",
      "Recovers automatically when the provider succeeds again.",
    ],
    how: [
      "No configuration required — the circuit breaker runs automatically on chat completions.",
      "Configure fallback targets on requests so traffic moves to a healthy provider during outages.",
      "Check request logs for error_type circuit_open when a provider was skipped.",
    ],
  },
  "auto-routing": {
    what: "Intelligent routing resolves model: \"auto\" to a concrete provider and model using the Feature Routing Policy for your request's metadata.feature (or the org's default policy).",
    does: [
      "Loads the feature's policy (or the default policy when no feature matches).",
      "If the policy has a Pinned Model and its provider is connected, routes there directly and skips every other setting.",
      "Otherwise applies the policy's goal, required capabilities, preferred providers/models, and any input-token rule.",
      "Records the decision on the request log so you can audit why a model was picked.",
    ],
    how: [
      "Set model: \"auto\" and optionally metadata: { feature: \"chat\" } on the request body.",
      "Configure one policy per feature (and a default policy) under Intelligent Routing in the dashboard.",
      "Optionally pin a policy to one model when you want a feature to always use it regardless of goal or preferences.",
      "Inspect request logs for requested_model, resolved model, and routing_reason (shows pinned_model when a pin resolved it).",
    ],
  },
  guardrails: {
    what: "Organization-wide safety and usage controls — PII, prompt injection, keywords, custom regex rules, max input tokens, and content moderation — applied to every API call.",
    does: [
      "Runs on all gateway-key traffic when enabled; no code changes in your app.",
      "Can detect, warn, mask, or block depending on each control’s action.",
      "Flags or blocks unsafe content (hate, violence, sexual, harassment, self-harm, and related) using OpenAI's moderation classifier, with per-category selection and a sensitivity threshold.",
      "Matches your own custom regex patterns (Employee IDs, project names, API keys, and more), each with its own detect/mask/block action.",
      "Logs violations in the dashboard; blocked requests do not appear in Request Logs.",
      "Includes a Policy Simulator: paste a prompt and see the verdict of every active guardrail plus the overall decision — a dry run that never hits a provider, logs nothing, and records no violation.",
    ],
    how: [
      "An admin opens Guardrails, enables the master switch, and configures each card.",
      "Choose an action per control (Disabled, Detect/Warn, Mask, or Block) and save.",
      "For content moderation, pick the categories to enforce and set the threshold — lower is stricter.",
      "For custom regex rules, add a rule with a label, pattern, and action; use the built-in tester to check matches before saving.",
      "Open the Simulator tab to test a prompt against your saved policy before enforcing with Block.",
      "Review Recent violations on the same page; adjust policies before enforcing with Block.",
    ],
  },
  hallucination: {
    what: "An asynchronous quality check that scores a sampled share of successful responses for how factually grounded they are — using an LLM-as-a-Judge. It never blocks, changes, or delays a response.",
    does: [
      "Judges a sampled percentage of successful responses after they're returned, producing a Confidence Score (0–100, higher is more trustworthy), a Risk Level (Low/Medium/High), and a short explanation.",
      "Runs entirely in the background on the platform's own model — it never adds request latency and never uses your provider keys or quota.",
      "Is fully org-configurable: a master on/off switch plus a sampling rate (any 1–100%, with 1/5/10/25/50/100 presets) to control evaluation cost.",
      "Shows a summary (evaluated count, average confidence, risk breakdown) and a paginated table of recent evaluations; click a row to see the verdict and the captured request/response.",
    ],
    how: [
      "An admin opens Hallucination Detection, flips the master switch on, and picks a sampling rate.",
      "Send normal API requests — sampled successful responses are judged automatically in the background.",
      "Review scores, risk levels, and explanations on the same page; click a row to open the detail drawer (request/response shown when payload logging is enabled).",
    ],
  },
  "cost-governance": {
    what: "Monthly budget caps that track organization spend and optionally block or reroute requests when you exceed your limit.",
    does: [
      "Tracks spend per calendar month (UTC) against a USD limit you set.",
      "Sends email alerts at configurable thresholds (e.g. 80%, 90%, 100%).",
      "Enforces Notify Only, Hard Stop, or Fallback Model when over budget.",
    ],
    how: [
      "An admin opens Cost Governance, enables the budget, and sets a monthly limit.",
      "Pick an enforcement policy and alert thresholds, then save.",
      "Monitor status on the same page and the Dashboard budget widget; past months appear in Billing history.",
    ],
  },
  "cost-forecast": {
    what: "A daily projection of where your month-end spend is heading — compared to your budget — so you can act before overspending.",
    does: [
      "Computes run-rate and trend projections from recent usage.",
      "Shows projected month-end cost, confidence, and breakdown by provider/model.",
      "Sends proactive forecast alerts when you are on track to cross budget thresholds.",
    ],
    how: [
      "Enable Cost Governance with a monthly limit (forecast comparison needs a budget target).",
      "Open Cost Governance and read the Spend forecast panel (updated once per day).",
      "Use live budget status for current spend; use the forecast for forward-looking planning.",
    ],
  },
  "cost-anomaly": {
    what: "A daily check that flags days when your AI spend spikes far above normal (e.g. 23× your typical day) and alerts your admins.",
    does: [
      "Compares the previous day's spend to your trailing 30-day daily average.",
      "Flags a day when it exceeds a configurable multiple (default 3×), with noise guards.",
      "Records each anomaly, shows it in the dashboard, and emails org admins once per spike.",
    ],
    how: [
      "Open Cost Governance, go to the Anomaly detection section, and turn it on.",
      "Set the alert threshold (× average) and minimum daily spend, then save.",
      "Review detected spikes in the Detected anomalies feed and the main dashboard alert.",
    ],
  },
  "what-if": {
    what: "A cost simulator that estimates how much you'd save by re-routing a feature's traffic to a different model, using your real request history.",
    does: [
      "Re-prices a slice of past requests (one feature on one model) at another model's rates.",
      "Shows what you actually paid, the projected cost on the target model, and the savings.",
      "Reads historical logs only — no change to live traffic, latency, or routing.",
    ],
    how: [
      "Open Cost Governance and go to the What-if calculator tab.",
      "Pick a time range, a feature, the model it ran on, and the model to switch to.",
      "Read the estimated savings; it's directional (recorded token counts are reused across models).",
    ],
  },
  responses: {
    what: "The OpenAI Responses API — an alternative to chat completions for OpenAI models, proxied at POST /v1/responses.",
    does: [
      "Passthrough OpenAI-only; no Anthropic translation.",
      "Supports streaming, retrieve/cancel/delete for background jobs, and standard logging/cost.",
    ],
    how: [
      "Use openai.responses.create() with the same gateway baseURL and apiKey.",
      "Store an OpenAI provider key; set stream: true for SSE if needed.",
      "Poll with GET /v1/responses/{id} for background responses until complete.",
    ],
  },
  metadata: {
    what: "Send any OpenAI-style metadata object; the gateway persists five supported keys — env, feature, customer_user_id, prompt_name, prompt_version — on the log row for filtering, cost attribution, and Prompt Analytics.",
    does: [
      "Persists only env, feature, customer_user_id, prompt_name, and prompt_version; any other keys are accepted but ignored for storage.",
      "Powers dashboard analytics filters (env, feature, customer_user_id).",
      "Treats prompt_name and prompt_version as platform-only Prompt Analytics tags: stored on the log but stripped from the body before forwarding, so they never reach the provider.",
    ],
    how: [
      "Add a metadata object to chat.completions.create (env, feature, customer_user_id, prompt_name, prompt_version).",
      "Use a stable, unique value for customer_user_id (DB id, UUID, Clerk/Auth0/Firebase id) — not a name or email.",
      "prompt_name is free text (may contain spaces, e.g. \"Customer Support Bot\") and prompt_version is a short string (e.g. \"v2\").",
      "Keep keys ≤ 64 characters and values ≤ 512 characters; filter by these tags on the Dashboard and Request Logs pages.",
    ],
  },
  "log-fields": {
    what: "Every proxied API call writes one request log row with tokens, cost, latency, status, and optional routing or budget context.",
    does: [
      "Records provider, model, token breakdowns, cost_usd, latency_ms, and errors.",
      "Captures rate-limit snapshots and routing decisions for auto requests.",
      "Writes in the background after your response — logging never blocks your call.",
    ],
    how: [
      "Browse logs under Request Logs in the dashboard.",
      "Click a row for full detail including rate limits, routing, and retry events.",
      "Use metadata filters for cost reconciliation (guardrail blocks are not logged here — see Guardrails).",
    ],
  },
  "cost-calculation": {
    what: "How Axion turns token counts into cost_usd using per-model rates — returned in API responses and stored on each log row.",
    does: [
      "Applies separate input, output, and cached-input rates per model.",
      "Includes reasoning tokens in output billing for OpenAI o-series / GPT-5.",
      "Returns null when the model has no pricing entry (request still succeeds).",
    ],
    how: [
      "Read cost_usd from usage on non-streaming responses.",
      "For streams, read cost from the gateway_metadata SSE event.",
      "Cross-check the pricing tables below against provider rate cards for billing-critical accuracy.",
    ],
  },
  "payload-logging": {
    what: "An optional org setting to store full request and response bodies alongside log metadata — off by default for privacy.",
    does: [
      "Saves prompts, messages, and completions in a separate store linked to each log row.",
      "Applies to all gateway-key traffic when enabled.",
      "Caps streamed response storage at 2 MB with a truncated flag when larger.",
    ],
    how: [
      "An admin enables Request & response payload logging under Organization settings.",
      "Wait up to ~60 seconds for the setting to propagate.",
      "Open Request Logs → click a row → Payload tab to view bodies; disable the toggle to stop new capture.",
    ],
  },
  "request-id": {
    what: "Correlation ids and rate-limit headers returned on every response — for support tickets and retry logic.",
    does: [
      "Returns x-gateway-request-id (req_…) on every gateway response.",
      "Forwards upstream x-request-id / request-id and rate-limit headers.",
      "Stores a normalized rate-limit snapshot on each request log row.",
    ],
    how: [
      "Use .withResponse() on the SDK or read response headers after a call.",
      "Save x-gateway-request-id when contacting Axion support.",
      "Save upstream x-request-id when escalating with OpenAI or Anthropic.",
    ],
  },
};
