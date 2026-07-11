// Shared page registry for the docs. Each entry is one navigable "page" — the
// nav, prev/next, per-page eyebrow, and which <Section> renders are all derived
// from this list, and the order here defines reading order. Kept in its own
// module so the view and the nav can both import it without a cycle.

export type DocSectionId =
  | "start"
  | "routing"
  | "reliability"
  | "governance"
  | "capabilities"
  | "observability"
  | "analytics"
  | "reference";

export type DocPageMeta = {
  id: string;
  label: string;
  /** Top-level nav section (collapsible in the sidebar). */
  section: DocSectionId;
  /** Sub-group within a section — shown when a section has multiple groups. */
  group: string;
};

/** Ordered top-level nav sections with short descriptions for the sidebar. */
export const DOC_SECTIONS: {
  id: DocSectionId;
  label: string;
  description: string;
}[] = [
  {
    id: "start",
    label: "Getting started",
    description: "Quickstart, first requests, and streaming",
  },
  {
    id: "observability",
    label: "Logging & metadata",
    description: "Tags, costs, payloads, and request ids",
  },
  {
    id: "analytics",
    label: "Analytics & insights",
    description: "Usage dashboards, quality scores, prompt and failure analytics",
  },
  {
    id: "routing",
    label: "Providers & routing",
    description: "OpenAI, Anthropic, and intelligent routing",
  },
  {
    id: "reliability",
    label: "Reliability",
    description: "Retries, fallbacks, timeouts, circuit breakers, and rate limits",
  },
  {
    id: "governance",
    label: "Safety & limits",
    description: "Guardrails, budgets, and spend forecasts",
  },
  {
    id: "capabilities",
    label: "Capabilities",
    description: "Vision, tools, structured outputs, and APIs",
  },
  {
    id: "reference",
    label: "Reference",
    description: "Endpoints, errors, and best practices",
  },
];

export const DOC_PAGES: DocPageMeta[] = [
  // ── Getting started ─────────────────────────────────────────────────────
  { id: "quickstart", label: "Quickstart", section: "start", group: "Setup" },
  {
    id: "provider-keys",
    label: "Provider keys (BYOK)",
    section: "start",
    group: "Keys",
  },
  {
    id: "api-keys",
    label: "Gateway API keys",
    section: "start",
    group: "Keys",
  },
  {
    id: "first-chat",
    label: "First chat completion",
    section: "start",
    group: "First requests",
  },
  {
    id: "streaming",
    label: "Streaming",
    section: "start",
    group: "First requests",
  },

  // ── Logging & metadata ──────────────────────────────────────────────────
  {
    id: "metadata",
    label: "Tagging requests",
    section: "observability",
    group: "Tags & fields",
  },
  {
    id: "log-fields",
    label: "Request Logs",
    section: "observability",
    group: "Tags & fields",
  },
  {
    id: "cost-calculation",
    label: "Cost calculation",
    section: "observability",
    group: "Tags & fields",
  },
  {
    id: "payload-logging",
    label: "Request & response payload logging",
    section: "observability",
    group: "Advanced logging",
  },
  {
    id: "request-id",
    label: "Read request IDs",
    section: "observability",
    group: "Advanced logging",
  },

  // ── Analytics & insights ────────────────────────────────────────────────
  {
    id: "analytics",
    label: "Usage & analytics",
    section: "analytics",
    group: "Dashboards",
  },
  {
    id: "response-score",
    label: "Response Score",
    section: "analytics",
    group: "Quality",
  },
  {
    id: "quality-score",
    label: "AI Quality Score",
    section: "analytics",
    group: "Quality",
  },
  {
    id: "prompt-analytics",
    label: "Prompt Analytics",
    section: "analytics",
    group: "Quality",
  },
  {
    id: "failure-intelligence",
    label: "Failure Intelligence",
    section: "analytics",
    group: "Failures",
  },

  // ── Providers & routing ─────────────────────────────────────────────────
  {
    id: "openai",
    label: "OpenAI",
    section: "routing",
    group: "Providers",
  },
  {
    id: "anthropic",
    label: "Anthropic",
    section: "routing",
    group: "Providers",
  },
  {
    id: "auto-routing",
    label: "Intelligent Routing",
    section: "routing",
    group: "Routing",
  },

  // ── Reliability ─────────────────────────────────────────────────────────
  {
    id: "retry",
    label: "Retry",
    section: "reliability",
    group: "Resilience",
  },
  {
    id: "fallback",
    label: "Fallback",
    section: "reliability",
    group: "Resilience",
  },
  {
    id: "timeout",
    label: "Timeout",
    section: "reliability",
    group: "Resilience",
  },
  {
    id: "circuit-breaker",
    label: "Circuit breaker",
    section: "reliability",
    group: "Resilience",
  },
  {
    id: "rate-limits",
    label: "Provider rate limits",
    section: "reliability",
    group: "Resilience",
  },

  // ── Safety & limits ─────────────────────────────────────────────────────
  {
    id: "guardrails",
    label: "Guardrails",
    section: "governance",
    group: "Safety",
  },
  {
    id: "hallucination",
    label: "Hallucination Detection",
    section: "governance",
    group: "Safety",
  },
  {
    id: "cost-governance",
    label: "Cost governance",
    section: "governance",
    group: "Cost management",
  },
  {
    id: "cost-forecast",
    label: "Cost Forecast",
    section: "governance",
    group: "Cost management",
  },
  {
    id: "cost-anomaly",
    label: "Cost Anomaly Detection",
    section: "governance",
    group: "Cost management",
  },
  {
    id: "what-if",
    label: "What-If Calculator",
    section: "governance",
    group: "Cost management",
  },
  {
    id: "cost-insights",
    label: "AI Cost Insights",
    section: "governance",
    group: "Cost management",
  },

  // ── Capabilities ────────────────────────────────────────────────────────
  { id: "vision", label: "Vision", section: "capabilities", group: "Features" },
  {
    id: "tools",
    label: "Tool Calling",
    section: "capabilities",
    group: "Features",
  },
  {
    id: "structured",
    label: "Structured Outputs & JSON Mode",
    section: "capabilities",
    group: "Features",
  },
  {
    id: "responses",
    label: "Responses API",
    section: "capabilities",
    group: "OpenAI APIs",
  },
  {
    id: "models",
    label: "List Models",
    section: "capabilities",
    group: "OpenAI APIs",
  },

  // ── Reference ───────────────────────────────────────────────────────────
  {
    id: "endpoints",
    label: "Endpoints",
    section: "reference",
    group: "API reference",
  },
  { id: "errors", label: "Errors", section: "reference", group: "API reference" },
  {
    id: "best-practices",
    label: "Best Practices",
    section: "reference",
    group: "API reference",
  },
];

export const PAGE_IDS = new Set(DOC_PAGES.map((p) => p.id));
export const DEFAULT_PAGE = DOC_PAGES[0].id;

/** Lookup helpers for nav and page chrome. */
export function getDocSection(id: DocSectionId) {
  return DOC_SECTIONS.find((s) => s.id === id);
}

export function getPageSection(pageId: string) {
  const page = DOC_PAGES.find((p) => p.id === pageId);
  return page ? getDocSection(page.section) : undefined;
}

/** Section → group → pages, preserving registry order. */
export function buildDocNavTree(): {
  section: (typeof DOC_SECTIONS)[number];
  groups: { group: string; items: DocPageMeta[] }[];
}[] {
  return DOC_SECTIONS.map((section) => {
    const pages = DOC_PAGES.filter((p) => p.section === section.id);
    const groups: { group: string; items: DocPageMeta[] }[] = [];
    for (const page of pages) {
      let bucket = groups.find((g) => g.group === page.group);
      if (!bucket) {
        bucket = { group: page.group, items: [] };
        groups.push(bucket);
      }
      bucket.items.push(page);
    }
    return { section, groups };
  });
}
