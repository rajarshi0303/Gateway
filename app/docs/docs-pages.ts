// Shared page registry for the docs. Each entry is one navigable "page" — the
// nav, prev/next, per-page eyebrow, and which <Section> renders are all derived
// from this list, and the order here defines reading order. Kept in its own
// module so the view and the nav can both import it without a cycle.

export type DocPageMeta = { id: string; label: string; group: string };

export const DOC_PAGES: DocPageMeta[] = [
  { id: "quickstart", label: "Quickstart", group: "Getting started" },
  { id: "setup", label: "Setup", group: "Getting started" },
  { id: "install", label: "Install the SDK", group: "Getting started" },
  { id: "configure", label: "Configure your client", group: "Getting started" },
  { id: "first-chat", label: "First chat completion", group: "Getting started" },
  { id: "streaming", label: "Streaming", group: "Getting started" },
  { id: "providers", label: "OpenAI & Anthropic", group: "Providers & routing" },
  { id: "reliability", label: "Reliability & timeouts", group: "Providers & routing" },
  { id: "circuit-breaker", label: "Circuit Breaker", group: "Providers & routing" },
  { id: "auto-routing", label: "Intelligent routing", group: "Providers & routing" },
  { id: "guardrails", label: "Guardrails", group: "Safety & limits" },
  { id: "cost-governance", label: "Cost Governance", group: "Safety & limits" },
  { id: "vision", label: "Vision", group: "Capabilities" },
  { id: "tools", label: "Tool calling", group: "Capabilities" },
  { id: "structured", label: "Structured outputs", group: "Capabilities" },
  { id: "responses", label: "Responses API", group: "Capabilities" },
  { id: "models", label: "List models", group: "Capabilities" },
  { id: "metadata", label: "Tagging requests", group: "Logging & metadata" },
  { id: "log-fields", label: "Request log fields", group: "Logging & metadata" },
  { id: "cost-calculation", label: "Cost calculation", group: "Logging & metadata" },
  { id: "payload-logging", label: "Payload logging", group: "Logging & metadata" },
  { id: "request-id", label: "Request id & rate limits", group: "Logging & metadata" },
  { id: "endpoints", label: "Endpoints", group: "Reference" },
  { id: "errors", label: "Errors", group: "Reference" },
  { id: "best-practices", label: "Best practices", group: "Reference" },
];

export const PAGE_IDS = new Set(DOC_PAGES.map((p) => p.id));
export const DEFAULT_PAGE = DOC_PAGES[0].id;
