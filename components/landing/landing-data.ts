import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Building2,
  DollarSign,
  FlaskConical,
  GitBranch,
  Key,
  Layers,
  Lock,
  Route,
  ScrollText,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";

export const LANDING_ANCHORS = {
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
    title: "Fragmented providers",
    description:
      "Different SDKs, keys, and failover logic scattered across services — every new model means more glue code.",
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
      "model: \"auto\" with cheapest, fastest, or balanced goals",
      "IF→THEN routing rules by task type and prompt size",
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
      "Per-request token and cost limits before providers are called",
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
};

export const BENTO_FEATURES: BentoFeature[] = [
  {
    title: "Intelligent routing",
    description: "model: \"auto\" with priority IF→THEN rules — right model per request without hardcoding.",
    icon: GitBranch,
    large: true,
  },
  {
    title: "Observability",
    description: "Cost, latency, and error charts with metadata breakdowns across 24h–90d windows.",
    icon: BarChart3,
    large: true,
  },
  {
    title: "Cost governance",
    description: "Monthly budgets, alert thresholds, hard stops, and fallback models.",
    icon: DollarSign,
  },
  {
    title: "Guardrails",
    description: "PII, injection, and keyword filters with a full violation audit log.",
    icon: Shield,
  },
  {
    title: "Request logs",
    description: "Every gateway call — routing reason, retries, rate limits, and optional payloads.",
    icon: ScrollText,
  },
  {
    title: "Playground & Compare",
    description: "Test prompts in real time and compare 2–6 models side-by-side.",
    icon: FlaskConical,
  },
  {
    title: "Multi-provider",
    description: "Anthropic via OpenAI-shaped API — one SDK for every provider.",
    icon: ArrowLeftRight,
  },
  {
    title: "Team workspace",
    description: "Org tenancy with admin and member roles, invites, and scoped access.",
    icon: Users,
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
  "Routing goals: cheapest, fastest, best_quality, balanced",
  "IF→THEN rules override auto-routing by context",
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
