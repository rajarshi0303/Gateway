import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  Brain,
  Cable,
  DollarSign,
  FlaskConical,
  GitBranch,
  PiggyBank,
  Route,
  ScanSearch,
  Layers,
  ScrollText,
  Shield,
  ShieldAlert,
  Timer,
  TrendingUp,
  Zap,
} from "lucide-react";

export const LANDING_ANCHORS = {
  platform: "platform",
  developers: "hero",
  governance: "governance",
  promptLab: "prompt-lab",
  routing: "routing",
  smartMemory: "smart-memory",
  mcpHub: "mcp-hub",
  analytics: "analytics",
} as const;

export const HERO_QUICKSTART = `import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

const completion = await openai.chat.completions.create({
  model: "auto",
  messages: [{ role: "user", content: "Hello!" }],
});`;

export const CODE_EXAMPLES = {
  typescript: `import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

const completion = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Summarize this ticket." }],
  metadata: {
    env: "production",
    feature: "support-bot",
  },
});`,
  python: `from openai import OpenAI
import os

client = OpenAI(
    base_url=os.environ["AI_GATE_API_URL"],
    api_key=os.environ["AI_GATE_API_KEY"],
)

completion = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Summarize this ticket."}],
    extra_body={
        "metadata": {
            "env": "production",
            "feature": "support-bot",
        }
    },
)`,
  curl: `curl -X POST "$AI_GATE_API_URL/chat/completions" \\
  -H "Authorization: Bearer $AI_GATE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "gpt-4o-mini",
    "messages": [{"role": "user", "content": "Summarize this ticket."}],
    "metadata": {"env": "production", "feature": "support-bot"}
  }'`,
} as const;

export type PlatformLayer = {
  id: string;
  title: string;
  headline: string;
  description: string;
  bullets: readonly string[];
  icon: LucideIcon;
  anchor: string;
};

export const PLATFORM_LAYERS: PlatformLayer[] = [
  {
    id: "gateway",
    title: "Gateway Engine",
    headline: "Who should answer?",
    description:
      "Connect OpenAI, Anthropic, and other AI providers through a single API. Axion intelligently selects the best model for every request, so your application never manages provider-specific integrations.",
    bullets: [
      "BYOK with OpenAI & Anthropic through one SDK",
      "Intelligent routing with model: \"auto\"",
      "Reliability, guardrails, and full observability built in",
    ],
    icon: Route,
    anchor: "routing",
  },
  {
    id: "memory",
    title: "Smart Memory",
    headline: "What should the AI know?",
    description:
      "Axion automatically injects the right context into every request using conversation history, user preferences, and connected application data, without manual prompt engineering or retrieval pipelines.",
    bullets: [
      "Automatically manage and sync memory",
      "Gmail, Outlook, and Google Drive connectors",
      "No ingestion pipelines or vector database setup",
    ],
    icon: Brain,
    anchor: "smart-memory",
  },
  {
    id: "mcp",
    title: "MCP Hub",
    headline: "What can the AI access or do?",
    description:
      "Register MCP tools once, and Axion securely orchestrates access to APIs, databases, internal systems, and third-party services on every request.",
    bullets: [
      "Centralized MCP server registry",
      "Policy-based tool access and execution",
      "Works with your existing gateway credentials",
    ],
    icon: Cable,
    anchor: "mcp-hub",
  },
];

export type ThreeLayerUseCase = {
  layerId: string;
  question: string;
  example: string;
  outcome: string;
};

export const THREE_LAYER_USE_CASES: ThreeLayerUseCase[] = [
  {
    layerId: "gateway",
    question: "Who should answer?",
    example: "Every task deserves the right AI model.",
    outcome:
      "Axion intelligently routes every request to the best model based on your routing policies, whether it's GPT for writing, Claude for coding, or another provider.",
  },
  {
    layerId: "memory",
    question: "What should the AI know?",
    example: "AI is only as good as its context.",
    outcome:
      "Axion automatically injects conversation history, user preferences, and application memory into every request, no repeated prompts required.",
  },
  {
    layerId: "mcp",
    question: "What can the AI do?",
    example: "AI should do more than generate text.",
    outcome:
      "Axion securely connects AI to MCP tools, allowing it to retrieve data, call APIs, and complete real-world tasks.",
  },
];

export const SMART_MEMORY_CONNECTORS = [
  "Gmail",
  "Outlook",
  "Google Drive",
] as const;

export const MCP_HUB_TOOLS = [
  "Gmail",
  "Google Calendar",
  "Slack",
  "Internal APIs",
] as const;

export type ReliabilityFeature = {
  label: string;
  description: string;
  icon: LucideIcon;
};

export const RELIABILITY_FEATURES: ReliabilityFeature[] = [
  {
    label: "Retry",
    description: "Automatic retries on transient provider errors.",
    icon: Zap,
  },
  {
    label: "Fallback",
    description: "Fail over to alternate models when primary fails.",
    icon: GitBranch,
  },
  {
    label: "Timeout",
    description: "Configurable per-request timeouts at the edge.",
    icon: Timer,
  },
  {
    label: "Circuit breaker",
    description: "Stop hammering unhealthy providers automatically.",
    icon: ShieldAlert,
  },
  {
    label: "Rate limits",
    description: "Protect upstream quotas and enforce fair usage.",
    icon: Activity,
  },
];

export const INTELLIGENT_ROUTING_EXAMPLE = `await openai.chat.completions.create({
  model: "auto",  // Axion picks the model
  messages: [{ role: "user", content: "Summarize this ticket." }],
  metadata: {
    feature: "support-bot",  // matches your routing policy
    env: "production",
  },
});`;

export const INTELLIGENT_ROUTING_RULES = [
  {
    label: "Pinned model & goal",
    description: "Lock a model or optimize for cost, latency, or quality.",
  },
  {
    label: "Required capabilities",
    description: "Route only to models that support vision, tools, etc.",
  },
  {
    label: "Preferred providers",
    description: "Prioritize specific providers or models for each feature.",
  },
  {
    label: "Input token routing",
    description:
      "Automatically choose models based on prompt size and token limits.",
  },
] as const;

export type GovernanceFeature = {
  id: string;
  title: string;
  headline: string;
  description: string;
  bullets: readonly string[];
  icon: LucideIcon;
};

export const GOVERNANCE_FEATURES: GovernanceFeature[] = [
  {
    id: "routing",
    title: "Intelligent Routing",
    headline: "Feature-based routing rules",
    description:
      "Route with model: \"auto\" — policies pick the best model from metadata and request context.",
    bullets: [
      "Pinned model, goal, and required capabilities",
      "Preferred providers and models",
      "Input token routing",
    ],
    icon: GitBranch,
  },
  {
    id: "guardrails",
    title: "Guardrails",
    headline: "Safety policies at the edge",
    description:
      "Block unsafe input and output before it reaches your users — with a full violation audit log.",
    bullets: [
      "PII detection, prompt injection, keyword blocking",
      "Content moderation and custom regex rules",
      "Policy simulator and max input tokens",
    ],
    icon: Shield,
  },
  {
    id: "hallucination",
    title: "Hallucination Detection",
    headline: "Catch unsupported claims",
    description:
      "Score response confidence, flag factual drift, and log every decision for review.",
    bullets: [
      "Async confidence scoring on sampled responses",
      "Block or flag low-trust outputs",
      "Enriches AI Quality Score over time",
    ],
    icon: ScanSearch,
  },
];

export type PromptLabFeature = {
  id: string;
  title: string;
  description: string;
  bullets: readonly string[];
  icon: LucideIcon;
};

export const PROMPT_LAB_FEATURES: PromptLabFeature[] = [
  {
    id: "playground",
    title: "Playground",
    description:
      "Test prompts and models in real time — tune temperature, system prompts, and streaming without writing code.",
    bullets: [
      "Live completions with your gateway keys",
      "All routed models and providers",
      "Metadata tags on every test run",
    ],
    icon: FlaskConical,
  },
  {
    id: "compare",
    title: "Compare Models",
    description:
      "Run the same prompt against 2–6 models side-by-side — compare latency, cost, and output quality instantly.",
    bullets: [
      "Side-by-side response panels",
      "Cost and latency per model",
      "Pick the best model for each use case",
    ],
    icon: BarChart3,
  },
];

export const DEV_STATS = [
  { label: "Seconds", value: "< 30" },
  { label: "API surface", value: "OpenAI-compatible" },
  { label: "Key exposure", value: "Server-side only" },
] as const;

export const SHOWCASE_STATS = [
  { label: "Total cost", value: "$1,284", hint: "Last 7 days", accent: "amber" as const },
  { label: "Requests", value: "48.2k", hint: "+12% vs prior", accent: "sky" as const },
  { label: "Error rate", value: "0.3%", hint: "Within SLO", accent: "emerald" as const },
  { label: "P95 latency", value: "840ms", hint: "Across providers", accent: "indigo" as const },
];

export const SHOWCASE_BARS = [
  { label: "support-bot", value: 42 },
  { label: "onboarding", value: 28 },
  { label: "search", value: 18 },
  { label: "other", value: 12 },
] as const;

export type ShowcaseCostInsight = {
  id: string;
  kind: "trend" | "comparison" | "top_spender" | "anomaly" | "optimization";
  severity: "info" | "warning" | "critical";
  title: string;
  body: string;
};

/** Static samples for the landing Cost Analytics tab (mirrors CostInsightsPanel). */
export const SHOWCASE_COST_INSIGHTS: ShowcaseCostInsight[] = [
  {
    id: "comparison:search",
    kind: "comparison",
    severity: "warning",
    title: "search requests cost 3.0× more than chat",
    body: "$486 on search vs $162 on chat this week — review routing or prompt size.",
  },
  {
    id: "top_spender:support-bot",
    kind: "top_spender",
    severity: "info",
    title: "Most expensive feature: support-bot",
    body: "$540 this week (42% of spend) across gpt-4o-mini and claude-sonnet-4.",
  },
];

export type ShowcaseFailureCluster = {
  id: string;
  title: string;
  severity: "info" | "warning" | "critical";
  count: number;
  trend: "up" | "down" | "flat";
  delta_pct: number | null;
  top_provider: string | null;
  top_model: string | null;
  models_affected: number;
  root_cause: string;
  suggested_fix: string;
};

/** Static samples for the landing Request Analytics tab (mirrors FailureIntelligencePanel). */
export const SHOWCASE_FAILURE_CLUSTERS: ShowcaseFailureCluster[] = [
  {
    id: "cluster:rate_limit",
    title: "Rate Limit Errors",
    severity: "warning",
    count: 12,
    trend: "up",
    delta_pct: 40,
    top_provider: "openai",
    top_model: "gpt-4o-mini",
    models_affected: 2,
    root_cause: "Provider request/token-per-minute limit was hit.",
    suggested_fix: "Raise your TPM/RPM tier or enable fallback routing.",
  },
  {
    id: "cluster:timeout",
    title: "Upstream Timeouts",
    severity: "info",
    count: 8,
    trend: "down",
    delta_pct: 15,
    top_provider: "anthropic",
    top_model: "claude-sonnet-4",
    models_affected: 1,
    root_cause: "The provider did not respond within the configured timeout.",
    suggested_fix: "Increase the per-request timeout or add a faster fallback model.",
  },
];

export type AnalyticsShowcaseTabId =
  | "observability"
  | "request-analytics"
  | "cost-analytics"
  | "prompt-analytics"
  | "quality-score"
  | "request-logs"
  | "cost-governance"
  | "cost-forecasting"
  | "cost-anomaly";

export type AnalyticsShowcaseTab = {
  id: AnalyticsShowcaseTabId;
  label: string;
  description: string;
  icon: LucideIcon;
};

export const ANALYTICS_SHOWCASE_TABS: AnalyticsShowcaseTab[] = [
  {
    id: "observability",
    label: "Observability",
    description: "Spend, reliability, and traffic in one unified view.",
    icon: BarChart3,
  },
  {
    id: "request-analytics",
    label: "Request Analytics",
    description:
      "Latency, failures, and rate-limit events — plus AI Failure Intelligence clusters with root cause and suggested fixes.",
    icon: Activity,
  },
  {
    id: "cost-analytics",
    label: "Cost Analytics",
    description:
      "Per-request USD cost with metadata breakdowns and plain-language AI Cost Insights.",
    icon: DollarSign,
  },
  {
    id: "prompt-analytics",
    label: "Prompt Analytics",
    description:
      "Usage, cost, quality, and reliability grouped by prompt_name and prompt_version metadata tags.",
    icon: Layers,
  },
  {
    id: "quality-score",
    label: "AI Quality Score",
    description: "Org-level reliability, latency, and trust signals.",
    icon: ScanSearch,
  },
  {
    id: "request-logs",
    label: "Request Logs",
    description: "Inspect every gateway call with full context.",
    icon: ScrollText,
  },
  {
    id: "cost-governance",
    label: "Cost Governance",
    description: "Monthly budgets, alerts, and over-budget behavior.",
    icon: PiggyBank,
  },
  {
    id: "cost-forecasting",
    label: "Cost Forecasting",
    description: "Project end-of-month spend from current run rate.",
    icon: TrendingUp,
  },
  {
    id: "cost-anomaly",
    label: "Anomaly Detection",
    description: "Spot unusual spend spikes automatically.",
    icon: ShieldAlert,
  },
];

export const SHOWCASE_LOG_ROWS = [
  {
    time: "14:32:08",
    model: "gpt-4o-mini",
    feature: "support-bot",
    env: "production",
    cost: "$0.0024",
    latency: "612ms",
    status: "ok" as const,
  },
  {
    time: "14:31:54",
    model: "claude-sonnet-4",
    feature: "onboarding",
    env: "production",
    cost: "$0.0081",
    latency: "1.2s",
    status: "ok" as const,
  },
  {
    time: "14:31:41",
    model: "gpt-4o-mini",
    feature: "search",
    env: "staging",
    cost: "$0.0000",
    latency: "—",
    status: "error" as const,
  },
  {
    time: "14:31:22",
    model: "gpt-4o-mini",
    feature: "support-bot",
    env: "production",
    cost: "$0.0019",
    latency: "488ms",
    status: "rate_limited" as const,
  },
] as const;

export const SHOWCASE_QUALITY_BREAKDOWN = [
  { label: "support-bot", score: 91 },
  { label: "onboarding", score: 84 },
  { label: "search", score: 78 },
  { label: "gpt-4o-mini", score: 88 },
  { label: "claude-sonnet-4", score: 86 },
] as const;

export const SHOWCASE_METADATA_TAGS = [
  { key: "env", value: "production" },
  { key: "feature", value: "support-bot" },
  { key: "customer_user_id", value: "usr_8f2k…" },
] as const;

export type ShowcasePromptTrend = "up" | "down" | "flat" | "new";

export const SHOWCASE_PROMPT_ROWS = [
  {
    name: "Customer Support Bot",
    usage: 18420,
    trend: "up" as ShowcasePromptTrend,
    trend_pct: 12,
    avg_cost: "$0.0024",
    avg_latency: "612ms",
    quality: 91,
    success: "99.2%",
    failure: "0.8%",
    hallucination: "0.3%",
  },
  {
    name: "Onboarding Assistant",
    usage: 9210,
    trend: "down" as ShowcasePromptTrend,
    trend_pct: 4,
    avg_cost: "$0.0081",
    avg_latency: "1.2s",
    quality: 84,
    success: "98.6%",
    failure: "1.4%",
    hallucination: "0.6%",
  },
  {
    name: "Search Summarizer",
    usage: 4380,
    trend: "new" as ShowcasePromptTrend,
    trend_pct: null,
    avg_cost: "$0.0019",
    avg_latency: "488ms",
    quality: 78,
    success: "97.1%",
    failure: "2.9%",
    hallucination: "1.1%",
  },
  {
    name: "Ticket Classifier",
    usage: 2150,
    trend: "flat" as ShowcasePromptTrend,
    trend_pct: null,
    avg_cost: "$0.0008",
    avg_latency: "320ms",
    quality: 88,
    success: "99.5%",
    failure: "0.5%",
    hallucination: "0.1%",
  },
] as const;

export const SHOWCASE_PROMPT_LEADERBOARDS = [
  {
    title: "Most used",
    rows: [
      { name: "Customer Support Bot", value: "18,420" },
      { name: "Onboarding Assistant", value: "9,210" },
      { name: "Search Summarizer", value: "4,380" },
    ],
  },
  {
    title: "Slowest",
    rows: [
      { name: "Onboarding Assistant", value: "1.2s" },
      { name: "Customer Support Bot", value: "612ms" },
      { name: "Search Summarizer", value: "488ms" },
    ],
  },
  {
    title: "Highest failure rate",
    rows: [
      { name: "Search Summarizer", value: "2.9%" },
      { name: "Onboarding Assistant", value: "1.4%" },
      { name: "Customer Support Bot", value: "0.8%" },
    ],
  },
] as const;

export type ProviderShowcaseId =
  | "openai"
  | "anthropic"
  | "gemini"
  | "mistral"
  | "groq"
  | "deepseek"
  | "perplexity"
  | "huggingface";

export type ProviderShowcase = {
  id: ProviderShowcaseId;
  name: string;
  models: readonly string[];
};

export const MODEL_SWITCH_EXAMPLE = `await openai.chat.completions.create({
  model: "gpt-4o-mini",        // OpenAI
  // model: "claude-sonnet-4",  // Anthropic
  // model: "gemini-2.0-flash",  // Gemini
  // model: "auto",              // Routing policy
  messages: [{ role: "user", content: "Hello!" }],
});`;

export const PROVIDER_SHOWCASE: ProviderShowcase[] = [
  {
    id: "openai",
    name: "OpenAI",
    models: ["GPT-4o", "GPT-4o mini", "o1"],
  },
  {
    id: "anthropic",
    name: "Anthropic",
    models: ["Claude Sonnet", "Claude Opus", "Claude Haiku"],
  },
  {
    id: "gemini",
    name: "Gemini",
    models: ["Gemini 2.0 Flash", "Gemini Pro"],
  },
  {
    id: "mistral",
    name: "Mistral",
    models: ["Mistral Large", "Codestral"],
  },
  {
    id: "groq",
    name: "Groq",
    models: ["Llama 3.3", "Mixtral"],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    models: ["DeepSeek V3", "DeepSeek R1"],
  },
  {
    id: "perplexity",
    name: "Perplexity",
    models: ["Sonar", "Sonar Pro"],
  },
  {
    id: "huggingface",
    name: "Hugging Face",
    models: ["Llama 3.1", "Mixtral"],
  },
];
