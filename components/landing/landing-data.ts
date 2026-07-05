import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Brain,
  Building2,
  Cable,
  DollarSign,
  FlaskConical,
  GitBranch,
  Key,
  Layers,
  Lock,
  Route,
  ScrollText,
  ScanSearch,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";

export const LANDING_ANCHORS = {
  platform: "platform",
  features: "features",
  howItWorks: "how-it-works",
  developers: "developers",
  security: "security",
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

export type ProblemCard = {
  title: string;
  description: string;
  icon: LucideIcon;
};

export const PROBLEMS: ProblemCard[] = [
  {
    title: "Fragmented AI stack",
    description:
      "Models, memory, tools, and observability live in different systems — every new capability means more glue code and another vendor.",
    icon: Layers,
  },
  {
    title: "Invisible spend",
    description:
      "No per-feature cost attribution until the invoice arrives. Finance and engineering see different numbers.",
    icon: DollarSign,
  },
  {
    title: "No guardrails at the edge",
    description:
      "PII leaks and prompt injection handled inconsistently in application code — policy varies by team.",
    icon: Shield,
  },
  {
    title: "Key sprawl",
    description:
      "Raw provider keys copied into env vars, CI secrets, and local machines — rotation is a nightmare.",
    icon: Key,
  },
];

export type HowItWorksStep = {
  step: number;
  title: string;
  description: string;
  outcome: string;
};

export const HOW_IT_WORKS: HowItWorksStep[] = [
  {
    step: 1,
    title: "Connect provider keys",
    description: "Paste your OpenAI and Anthropic credentials once in the dashboard.",
    outcome: "Encrypted, org-scoped BYOK storage",
  },
  {
    step: 2,
    title: "Issue gateway keys",
    description: "Create revocable ag_live_… keys per app, environment, or service.",
    outcome: "Disposable keys — never expose provider secrets",
  },
  {
    step: 3,
    title: "Call via OpenAI SDK",
    description: "Point baseURL and apiKey at Axion. Same API your team already uses.",
    outcome: "Route, govern, and observe every request",
  },
];

export type PlatformLayer = {
  id: string;
  title: string;
  headline: string;
  description: string;
  status: "live" | "roadmap";
  bullets: readonly string[];
  icon: LucideIcon;
};

export const PLATFORM_LAYERS: PlatformLayer[] = [
  {
    id: "gateway",
    title: "API Gateway",
    headline: "Route, govern, and observe every model call",
    description:
      "The production control plane that ships today — multi-provider routing, guardrails, budgets, and full request visibility through one OpenAI-compatible surface.",
    status: "live",
    bullets: [
      "OpenAI & Anthropic via one SDK",
      "Feature Routing Policies and model: \"auto\"",
      "Guardrails, budgets, and request logs",
    ],
    icon: Route,
  },
  {
    id: "memory",
    title: "Memory Layer",
    headline: "Persistent context across sessions and agents",
    description:
      "Org-scoped memory that travels with your applications — recall user context, conversation history, and knowledge without rebuilding retrieval in every service.",
    status: "roadmap",
    bullets: [
      "Cross-session recall at the edge",
      "Scoped stores per app or customer",
      "Injected into completions automatically",
    ],
    icon: Brain,
  },
  {
    id: "mcp",
    title: "MCP Hub",
    headline: "Tools and data through Model Context Protocol",
    description:
      "Connect databases, APIs, and internal systems to your models through a governed MCP layer — one place to register, authorize, and audit tool access.",
    status: "roadmap",
    bullets: [
      "Centralized MCP server registry",
      "Policy-gated tool invocation",
      "Works with your existing gateway keys",
    ],
    icon: Cable,
  },
];

export type Pillar = {
  id: string;
  title: string;
  headline: string;
  bullets: string[];
  href: string;
  icon: LucideIcon;
};

export const PILLARS: Pillar[] = [
  {
    id: "route",
    title: "Route",
    headline: "Intelligent multi-provider routing",
    bullets: [
      "model: \"auto\" with Feature Routing Policies per metadata.feature",
      "Per-policy goals, capabilities, preferences, and input-token rules",
      "Retries, fallbacks, and circuit breaker on unhealthy providers",
    ],
    href: "/docs",
    icon: Route,
  },
  {
    id: "govern",
    title: "Govern",
    headline: "Policy and spend control at the edge",
    bullets: [
      "Guardrails for PII, prompt injection, and keyword filters",
      "Monthly budgets with alerts, hard stops, and fallback models",
      "Max input token limits before providers are called",
    ],
    href: "/docs",
    icon: ShieldCheck,
  },
  {
    id: "observe",
    title: "Observe",
    headline: "Full visibility into every AI call",
    bullets: [
      "Dashboard analytics: cost, latency, errors, tokens — 24h to 90d",
      "Metadata breakdowns by env, feature, and customer_user_id",
      "Request logs with routing decisions, retries, and payloads",
    ],
    href: "/docs",
    icon: Activity,
  },
];

export type BentoFeature = {
  title: string;
  description: string;
  icon: LucideIcon;
  large?: boolean;
  status?: "live" | "roadmap";
};

export const BENTO_FEATURES: BentoFeature[] = [
  {
    title: "Intelligent routing",
    description: "model: \"auto\" — dashboard Feature Routing Policies pick the model from metadata.feature.",
    icon: GitBranch,
    large: true,
    status: "live",
  },
  {
    title: "Observability",
    description: "Cost, latency, and error charts with metadata breakdowns across 24h–90d windows.",
    icon: BarChart3,
    large: true,
    status: "live",
  },
  {
    title: "Memory Layer",
    description: "Persistent, org-scoped context injected at the edge — so agents remember without custom RAG plumbing.",
    icon: Brain,
    status: "roadmap",
  },
  {
    title: "MCP Hub",
    description: "Register and govern Model Context Protocol servers — connect tools and data through one audited layer.",
    icon: Cable,
    status: "roadmap",
  },
  {
    title: "Hallucination detection",
    description: "Catch unsupported claims and factual drift at the edge — score confidence, block or flag responses, and log every decision.",
    icon: ScanSearch,
    status: "roadmap",
  },
  {
    title: "Cost governance",
    description: "Monthly budgets, alert thresholds, hard stops, and fallback models.",
    icon: DollarSign,
    status: "live",
  },
  {
    title: "Guardrails",
    description: "PII, injection, and keyword filters with a full violation audit log.",
    icon: Shield,
    status: "live",
  },
  {
    title: "Request logs",
    description: "Every gateway call — routing reason, retries, rate limits, and optional payloads.",
    icon: ScrollText,
    status: "live",
  },
  {
    title: "Playground & Compare",
    description: "Test prompts in real time and compare 2–6 models side-by-side.",
    icon: FlaskConical,
    status: "live",
  },
  {
    title: "Multi-provider",
    description: "Anthropic via OpenAI-shaped API — one SDK for every provider.",
    icon: ArrowLeftRight,
    status: "live",
  },
  {
    title: "Team workspace",
    description: "Org tenancy with admin and member roles, invites, and scoped access.",
    icon: Users,
    status: "live",
  },
];

export const DEV_STATS = [
  { label: "Minutes to integrate", value: "< 10" },
  { label: "API surface", value: "OpenAI-compatible" },
  { label: "Key exposure", value: "Server-side only" },
] as const;

export const RELIABILITY_ITEMS = [
  "Automatic retries with configurable backoff",
  "Fallback targets when primary provider fails",
  "Request timeouts and rate-limit forwarding",
  "x-gateway-request-id on every response",
] as const;

export const ROUTING_ITEMS = [
  "Per-feature policies: goal, capabilities, preferences, input-token rules",
  "metadata.feature selects the policy; default policy when none matches",
  "Circuit breaker skips unhealthy providers for 5 minutes",
  "model: \"auto\" lets the gateway decide per request",
] as const;

export type TrustCard = {
  title: string;
  description: string;
  icon: LucideIcon;
};

export const TRUST_CARDS: TrustCard[] = [
  {
    title: "Encrypted provider keys",
    description: "AES-256-GCM at rest. Your OpenAI and Anthropic credentials never leave your org boundary.",
    icon: Lock,
  },
  {
    title: "Hashed gateway keys",
    description: "SHA-256 hashed ag_live_… keys with one-time reveal at creation — same pattern as production API keys.",
    icon: Key,
  },
  {
    title: "Organization isolation",
    description: "Every key, log, policy, and budget is scoped to your Clerk organization — strict multi-tenancy.",
    icon: Building2,
  },
  {
    title: "Role-based access",
    description: "Admin and member roles control who can mutate keys, policies, and team settings.",
    icon: Users,
  },
];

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
