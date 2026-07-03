// Shared page registry for the docs. Each entry is one navigable "page" — the
// nav, prev/next, per-page eyebrow, and which <Section> renders are all derived
// from this list, and the order here defines reading order. Kept in its own
// module so the view and the nav can both import it without a cycle.

export type DocSectionId =
  | "start"
  | "dashboard"
  | "routing"
  | "governance"
  | "capabilities"
  | "observability"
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
    description: "Install, configure, and send your first request",
  },
  {
    id: "dashboard",
    label: "Dashboard",
    description: "Analytics, playground, logs, and team settings",
  },
  {
    id: "routing",
    label: "Providers & routing",
    description: "OpenAI, Anthropic, failover, and auto-routing",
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
    id: "observability",
    label: "Logging & metadata",
    description: "Tags, costs, payloads, and request ids",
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
  { id: "setup", label: "Setup", section: "start", group: "Setup" },
  { id: "install", label: "Install the SDK", section: "start", group: "Setup" },
  {
    id: "configure",
    label: "Configure your client",
    section: "start",
    group: "Setup",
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

  // ── Dashboard ───────────────────────────────────────────────────────────
  {
    id: "dashboard-overview",
    label: "Dashboard & analytics",
    section: "dashboard",
    group: "Overview",
  },
  {
    id: "playground",
    label: "Playground",
    section: "dashboard",
    group: "Testing",
  },
  {
    id: "compare-models",
    label: "Compare models",
    section: "dashboard",
    group: "Testing",
  },
  {
    id: "request-logs-ui",
    label: "Request logs",
    section: "dashboard",
    group: "Monitoring",
  },
  {
    id: "roles-and-access",
    label: "Roles & access",
    section: "dashboard",
    group: "Organization",
  },
  {
    id: "team",
    label: "Team management",
    section: "dashboard",
    group: "Organization",
  },
  {
    id: "account",
    label: "Account settings",
    section: "dashboard",
    group: "Organization",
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
    id: "reliability",
    label: "Reliability & timeouts",
    section: "routing",
    group: "Resilience",
  },
  {
    id: "circuit-breaker",
    label: "Circuit breaker",
    section: "routing",
    group: "Resilience",
  },
  {
    id: "auto-routing",
    label: "Intelligent routing",
    section: "routing",
    group: "Routing",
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
    label: "Hallucination detection",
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
    label: "Cost forecast",
    section: "governance",
    group: "Cost management",
  },
  {
    id: "cost-anomaly",
    label: "Cost anomaly detection",
    section: "governance",
    group: "Cost management",
  },
  {
    id: "what-if",
    label: "What-if calculator",
    section: "governance",
    group: "Cost management",
  },

  // ── Capabilities ────────────────────────────────────────────────────────
  { id: "vision", label: "Vision", section: "capabilities", group: "Features" },
  {
    id: "tools",
    label: "Tool calling",
    section: "capabilities",
    group: "Features",
  },
  {
    id: "structured",
    label: "Structured outputs",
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
    label: "List models",
    section: "capabilities",
    group: "OpenAI APIs",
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
    label: "Request log fields",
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
    label: "Payload logging",
    section: "observability",
    group: "Advanced logging",
  },
  {
    id: "request-id",
    label: "Request id & rate limits",
    section: "observability",
    group: "Advanced logging",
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
    label: "Best practices",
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
