"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, AlertTriangle, Info } from "lucide-react";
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

const QUICKSTART_CONFIGURE = `Dashboard
├── Provider Keys → Add OpenAI / Anthropic key
└── API Keys → Create Gateway API Key`;

const QUICKSTART_INSTALL = `npm install openai`;

const QUICKSTART_CLIENT = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "http://localhost:5000/openai/v1",
  apiKey: process.env.AI_GATE_API_KEY,
});`;

const QUICKSTART_REQUEST = `const completion = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "Hello, world!",
    },
  ],
});`;

const OPENAI_PROVIDER_NAV = `Dashboard
└── Provider Keys
    └── Add OpenAI API Key`;

const OPENAI_FIRST_REQUEST = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "Hello",
    },
  ],
});`;

const OPENAI_HEADERS_TS = `await client.chat.completions.create(
  {
    model: "gpt-4o-mini",
    messages: [
      {
        role: "user",
        content: "Hi",
      },
    ],
  },
  {
    headers: {
      "OpenAI-Organization": "org_abc123",
      "OpenAI-Project": "proj_xyz789",
    },
  },
);`;

const REASONING_TS = `await client.chat.completions.create({
  model: "o4-mini",
  reasoning_effort: "medium",
  messages: [
    {
      role: "user",
      content: "Plan a week-long trip to Tokyo.",
    },
  ],
});`;

// Multi-provider routing
const ANTHROPIC_PROVIDER_NAV = `Dashboard
└── Provider Keys
    └── Add Anthropic API Key`;

const ANTHROPIC_FIRST_REQUEST = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "claude-sonnet-4-6",
  messages: [
    {
      role: "user",
      content: "Summarize this document.",
    },
  ],
});`;

const ANTHROPIC_PROVIDER_OPTIONS = `await client.chat.completions.create({
  model: "claude-opus-4-5",
  messages: [
    {
      role: "user",
      content: "Plan a complex refactor.",
    },
  ],
  provider_options: {
    anthropic: {
      thinking: {
        type: "enabled",
        budget_tokens: 4000,
      },
      top_k: 40,
      cache_control: {
        type: "ephemeral",
      },
    },
  },
});`;

// Intelligent routing (V2) — feature routing policies
const AUTO_ROUTING_NAV = `Dashboard
└── Intelligent Routing
    ├── Default Policy
    ├── Chat
    ├── Code Assistant
    └── Customer Support`;

const AUTO_ROUTING_REQUEST = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "auto",
  messages: [
    {
      role: "user",
      content: "Refactor this function.",
    },
  ],
  metadata: {
    feature: "code_assistant",
  },
});`;

const AUTO_ROUTING_PRIORITY = `model: "auto"
        │
        ▼
Feature Routing Policy
        │
        ▼
Pinned Model?
        │
      Yes ─────► Use pinned model
        │
       No
        ▼
Required Capabilities
        ▼
Preferred Providers / Models
        ▼
Goal Ranking
        ▼
Selected Model`;

const AUTO_ROUTING_DEFAULT = `{
  "model": "auto"
}`;

const AUTO_ROUTING_LOG_EXAMPLE = `{
  "requested_model": "auto",
  "provider": "anthropic",
  "model": "claude-opus-4-8",
  "routing_goal": "best_quality",
  "routing_reason": "Highest quality score."
}`;

const RETRY_CONFIGURE = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "gpt-4o",
  messages: [
    {
      role: "user",
      content: "Summarize this incident report.",
    },
  ],
  retry: {
    maxAttempts: 4,
  },
} as Parameters<typeof client.chat.completions.create>[0]);`;

const RETRY_FLOW = `Request
   │
   ▼
Provider
   │
429 or 5xx?
   │
  Yes
   ▼
Wait (Exponential Backoff + Jitter)
   │
Retry
   │
Success?
   │
 ├── Yes → Return response
 └── No  → Retry until maxAttempts
                 │
                 ▼
             Return error`;

const FALLBACK_CONFIGURE = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "gpt-4o",
  messages: [
    {
      role: "user",
      content: "Summarize this incident report.",
    },
  ],
  fallback: {
    enabled: true,
    targets: [
      {
        provider: "anthropic",
        model: "claude-sonnet-4-6",
      },
    ],
  },
} as Parameters<typeof client.chat.completions.create>[0]);`;

const FALLBACK_FLOW = `Request
    │
    ▼
Primary Model
    │
    ▼
Retries Exhausted?
    │
    ├── No → Return response
    │
    └── Yes
         │
         ▼
Fallback Target 1
         │
         ▼
Success?
    ├── Yes → Return response
    └── No
         │
         ▼
Fallback Target 2
         │
         ▼
Continue until a model succeeds
or all targets are exhausted.`;

const TIMEOUT_CONFIGURE = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "gpt-4o",
  messages: [
    {
      role: "user",
      content: "Summarize this incident report.",
    },
  ],
  timeout: {
    totalMs: 240_000,
    perAttemptMs: 90_000,
  },
} as Parameters<typeof client.chat.completions.create>[0]);`;

const TIMEOUT_FLOW = `Request
    │
    ▼
Start totalMs timer
    │
    ▼
Provider Attempt
    │
    ├── perAttemptMs exceeded?
    │         │
    │         ├── Retry / Fallback
    │         └── Continue
    │
    ▼
totalMs exceeded?
    │
    ├── Yes → Return 504
    └── No  → Continue`;

// Circuit Breaker
const CB_FALLBACK_CONFIGURE = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "Hello",
    },
  ],
  fallback: {
    enabled: true,
    targets: [
      {
        provider: "anthropic",
        model: "claude-haiku-4-5",
      },
    ],
  },
} as Parameters<typeof client.chat.completions.create>[0]);`;

const CB_FLOW = `Request
    │
    ▼
Primary Provider
    │
    ▼
Retries Exhausted?
    │
    ├── No → Success
    │
    └── Yes
         │
         ▼
Qualifying Failure?
         │
         ├── No → Return error
         │
         └── Yes
              │
              ▼
Open Circuit (5 min)
              │
              ▼
Fallback Provider
              │
              ▼
Success`;

const RATE_LIMIT_READ = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

const { response } = await client.chat.completions
  .create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "user",
        content: "Hi",
      },
    ],
  })
  .withResponse();

console.log(response.headers.get("x-ratelimit-remaining-tokens"));
console.log(response.headers.get("anthropic-ratelimit-tokens-remaining"));`;

const GUARDRAILS_NAV = `Dashboard
└── Guardrails
    ├── Enable Guardrails
    ├── Configure Policies
    ├── Policy Simulator
    └── Recent Violations`;

const GUARDRAILS_LIFECYCLE = `Client Request
      │
      ▼
Guardrails
      │
      ├── Detect
      ├── Mask
      ├── Block
      ▼
AI Provider
      │
      ▼
Response
      │
      ▼
Output Guardrails
      │
      ▼
Client`;

const GUARDRAILS_ERROR_POLICY_BLOCK = `{
  "error": {
    "type": "guardrail_blocked",
    "code": "pii"
  }
}`;

const GUARDRAILS_ERROR_USAGE_LIMIT = `{
  "error": {
    "type": "guardrail_limit_exceeded",
    "code": "max_input_tokens"
  }
}`;

const HALLUCINATION_NAV = `Dashboard
└── Hallucination Detection
    ├── Enable Detection
    ├── Sampling Rate
    └── Save Settings`;

const HALLUCINATION_REQUEST = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "Who won the 2019 Nobel Prize in Physics?",
    },
  ],
});`;

const HALLUCINATION_FLOW = `Client Request
      │
      ▼
AI Provider
      │
      ▼
Response Returned
      │
      ▼
Background Evaluation
      │
      ▼
Confidence Score
Risk Level
Explanation
      │
      ▼
Dashboard`;

const COST_GOVERNANCE_NAV = `Dashboard
└── Cost Governance
    ├── Enable Budget
    ├── Monthly Budget (USD)
    ├── Enforcement Policy
    ├── Alert Thresholds
    └── Save Settings`;

const COST_GOVERNANCE_REQUEST = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "Hello",
    },
  ],
});`;

const COST_GOVERNANCE_LIFECYCLE = `Request
    │
    ▼
Current Monthly Spend
    │
    ▼
Within Budget?
    │
    ├── Yes → Process normally
    │
    └── No
         │
         ▼
Enforcement Policy
         │
         ├── Notify Only
         ├── Hard Stop
         └── Fallback Model`;

const COST_GOVERNANCE_ERROR_HARD_STOP = `HTTP 403

{
  "error": {
    "type": "budget_exceeded",
    "code": "budget_exceeded"
  }
}`;

const COST_FORECAST_NAV = `Dashboard
└── Cost Governance
    └── Spend Forecast
        ├── Projected Month-End Spend
        ├── Budget Utilization
        ├── Confidence
        └── Provider & Model Breakdown`;

const COST_ANOMALY_NAV = `Dashboard
└── Cost Governance
    └── Anomaly Detection
        ├── Enable Detection
        ├── Alert Threshold
        ├── Minimum Daily Spend
        └── Save Settings`;

const COST_ANOMALY_FLOW = `Yesterday's Spend
        │
        ▼
Compare to
30-Day Daily Average
        │
        ▼
Above Threshold?
        │
   ├── No → No action
   └── Yes
        │
        ▼
Record Anomaly
        │
        ├── Dashboard Alert
        ├── Email Notification
        └── Alert History`;

const WHAT_IF_TAG_REQUEST = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "gpt-5",
  messages: [
    {
      role: "user",
      content: "Summarize this support ticket.",
    },
  ],
  metadata: {
    feature: "chat",
  },
});`;

const WHAT_IF_NAV = `Dashboard
└── Cost Governance
    └── What-If Calculator
        ├── Time Range
        ├── Feature
        ├── Current Model
        └── Target Model`;

const WHAT_IF_FLOW = `Historical Requests
        │
        ▼
Select Feature
        │
        ▼
Reuse Recorded Token Usage
        │
        ▼
Apply Target Model Pricing
        │
        ▼
Projected Cost
        │
        ▼
Savings Estimate`;

const VISION_ENCODE_IMAGE = `import fs from "node:fs";

const image = fs
  .readFileSync("./diagram.png")
  .toString("base64");`;

const VISION_ANALYZE_IMAGE = `await openai.chat.completions.create({
  model: "gpt-4o",
  messages: [
    {
      role: "user",
      content: [
        {
          type: "text",
          text: "What's in this image?",
        },
        {
          type: "image_url",
          image_url: {
            url: \`data:image/png;base64,\${image}\`,
          },
        },
      ],
    },
  ],
});`;

const TOOLS_DEFINE = `const tools = [
  {
    type: "function" as const,
    function: {
      name: "get_weather",
      description: "Get the current weather for a city.",
      parameters: {
        type: "object",
        properties: {
          city: {
            type: "string",
          },
        },
        required: ["city"],
      },
    },
  },
];`;

const TOOLS_SEND_REQUEST = `const completion = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "What's the weather in Tokyo?",
    },
  ],
  tools,
});`;

const TOOLS_HANDLE_CALLS = `const toolCall =
  completion.choices[0].message.tool_calls?.[0];

console.log(toolCall?.function.name);
console.log(toolCall?.function.arguments);`;

const TOOLS_FLOW = `Your App
     │
     ▼
OpenAI Tool Definition
     │
     ▼
Axion
     │
     ├── OpenAI → Pass through
     └── Anthropic → Translate
     ▼
AI Provider
     │
     ▼
Tool Call
     │
     ▼
Your Function
     │
     ▼
Tool Result
     │
     ▼
Continue Conversation`;

const STRUCTURED_DEFINE_SCHEMA = `import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

const Recipe = z.object({
  title: z.string(),
  ingredients: z.array(z.string()),
  steps: z.array(z.string()),
});`;

const STRUCTURED_GENERATE = `const completion = await openai.chat.completions.parse({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "Give me a recipe for ramen.",
    },
  ],
  response_format: zodResponseFormat(Recipe, "recipe"),
});

const recipe = completion.choices[0].message.parsed;`;

const STRUCTURED_FLOW = `Your App
     │
     ▼
OpenAI SDK
(parse / response_format)
     │
     ▼
Axion
     │
     ├── OpenAI → Pass through
     └── Anthropic → Translate
     ▼
AI Provider
     │
     ▼
Structured Response
     │
     ▼
Typed Object`;

// Responses API (OpenAI-only)
const RESPONSES_CREATE = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

const response = await client.responses.create({
  model: "gpt-4o-mini",
  input: "Write a haiku about the ocean.",
});

console.log(response.output_text);`;

const RESPONSES_STREAM_TS = `const stream = await client.responses.create({
  model: "gpt-4o-mini",
  input: "Tell me a short story.",
  stream: true,
});

for await (const event of stream) {
  if (event.type === "response.output_text.delta") {
    process.stdout.write(event.delta);
  }
}`;

const RESPONSES_BACKGROUND_ENDPOINTS = `POST   /v1/responses
GET    /v1/responses/{id}
POST   /v1/responses/{id}/cancel
DELETE /v1/responses/{id}`;

const MODELS_LIST = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

const models = await client.models.list();

for (const model of models.data) {
  console.log(model.id);
}`;

const ENDPOINTS_BASE_URL = `http://localhost:5000/openai/v1`;

const ENDPOINTS_AUTH_HEADER = `Authorization: Bearer ag_live_...`;

const ERRORS_HANDLE = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

try {
  await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "user",
        content: "Hello",
      },
    ],
  });
} catch (err) {
  if (err instanceof OpenAI.APIError) {
    console.log(err.status);
    console.log(err.code);
    console.log(err.message);
  }
}`;

const BEST_PRACTICES_ENV_VARS = `AI_GATE_API_KEY=ag_live_...
AI_GATE_API_URL=http://localhost:5000/openai/v1`;

const BEST_PRACTICES_METADATA = `metadata: {
  env: "production",
  feature: "support-bot",
  customer_user_id: "usr_123"
}`;

const BEST_PRACTICES_RETRY_FALLBACK = `retry: {
  maxAttempts: 3
},

fallback: {
  enabled: true,
  targets: [
    {
      provider: "anthropic",
      model: "claude-haiku-4-5"
    }
  ]
}`;

// First chat completion
const FIRST_CHAT_CLIENT = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});`;

const FIRST_CHAT_COMPLETION = `const completion = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "Hello, world!",
    },
  ],
});

console.log(completion.choices[0].message.content);`;

const FIRST_CHAT_COST = `const usage = completion.usage as typeof completion.usage & {
  cost_usd?: number | null;
};

console.log(usage?.cost_usd);
console.log(usage?.total_tokens);`;

const STREAMING_REQUEST = `const stream = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "Tell me a short story.",
    },
  ],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}`;

const METADATA_REQUEST = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "Hi",
    },
  ],
  metadata: {
    env: "production",
    feature: "support-bot",
    customer_user_id: "usr_8a92c4f1",
    prompt_name: "Customer Support Bot",
    prompt_version: "v2",
  },
});`;

const LOG_FIELDS_REQUEST = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "Hello",
    },
  ],
});`;

const LOG_FIELDS_NAV = `Dashboard
└── Request Logs
    └── Select a request`;

const AUTO_ROUTING_LOG_JSON = `{
  "model": "auto"
}`;

const COST_READ_NON_STREAMING = `const completion = await client.chat.completions.create(...);

console.log(completion.usage?.cost_usd);`;

const COST_FORMULA = `Cost =
Fresh Input Tokens × Input Rate
+ Cached Input Tokens × Cache Rate
+ Output Tokens × Output Rate`;

const COST_EXAMPLE_OPENAI = `Input Tokens:          2,000
Cached Input Tokens:   1,000
Output Tokens:           200

Estimated Cost:
$0.005750`;

const COST_EXAMPLE_ANTHROPIC = `Input Tokens:          3,000
Cached Input Tokens:     500
Output Tokens:           150

Estimated Cost:
$0.009900`;

const PAYLOAD_LOGGING_NAV = `Dashboard
└── Settings
    └── Organization
        └── Request & Response Payload Logging`;

const PAYLOAD_LOGGING_REQUEST = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "What is our SLA?",
    },
  ],
});`;

const REQUEST_ID_READ = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY,
});

const { data, response } = await client.chat.completions
  .create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "user",
        content: "Hi",
      },
    ],
  })
  .withResponse();

console.log(response.headers.get("x-gateway-request-id"));
console.log(response.headers.get("x-request-id"));`;

const GATEWAY_METADATA_SSE = `event: gateway_metadata

data: {
  "cost_usd": 0.000020,
  "usage": {
    "prompt_tokens": 10,
    "completion_tokens": 5,
    "total_tokens": 15,
    "cached_tokens": 0
  }
}`;

// Provider keys (BYOK) & gateway API keys
const PROVIDER_KEYS_NAV = `Dashboard
└── Provider Keys
    ├── Add OpenAI API Key
    └── Add Anthropic API Key`;

const API_KEYS_NAV = `Dashboard
└── API Keys
    └── Create Gateway API Key`;

const API_KEY_FORMAT = `ag_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   │
   └── shown once at creation — copy and store it securely`;

const KEYS_CLIENT = `import OpenAI from "openai";

// Your application authenticates with a Gateway API key.
// The org's provider keys stay encrypted on the server — you never send them.
const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY, // ag_live_...
});`;

// Analytics & insights
const ANALYTICS_NAV = `Dashboard
└── Analytics
    ├── Usage        (requests, tokens, latency)
    ├── Cost         (spend by provider / model / feature)
    └── Reliability  (errors, rate limits, failures)`;

const RESPONSE_SCORE_JSON = `{
  "response_score": 92,
  "response_score_breakdown": {
    "version": 1,
    "score": 92,
    "components": {
      "reliability": 100,
      "latency": 88,
      "trustworthiness": 90
    },
    "coverage": ["reliability", "latency", "trustworthiness"]
  },
  "response_scored_at": "2026-07-11T10:32:04Z"
}`;

const QUALITY_SCORE_NAV = `Dashboard
└── Analytics
    └── AI Quality Score
        ├── Today  (rolling 24h)
        ├── 7-day
        └── 30-day
            ├── By model
            ├── By provider
            └── By feature`;

const PROMPT_ANALYTICS_TAGS = `await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    { role: "user", content: "Summarize this support ticket." },
  ],
  metadata: {
    prompt_name: "ticket-summary",
    prompt_version: "v3",
  },
});`;

const PROMPT_ANALYTICS_NAV = `Dashboard
└── Analytics
    └── Prompt Analytics
        └── Select a prompt → per-version breakdown`;

const FAILURE_CLUSTER_EXAMPLE = `Rate Limit Errors (12)
  Provider:      openai
  Top model:     gpt-4o
  Root cause:    Provider TPM limit reached
  Suggested fix: Raise your OpenAI rate-limit tier, or enable fallback
  Trend:         ▲ 40% vs previous period
  Severity:      critical`;

const COST_INSIGHTS_EXAMPLE = `• gpt-5 usage increased 43% this week            [warning]
• search requests cost 3.0× more than chat       [info]
• Most expensive feature: customer-support-ai    [info]
• 78% of spend is concentrated in one model      [info]`;

const ROUTING_RESPONSE_OBJECT = `{
  "id": "chatcmpl_...",
  "choices": [ /* ... */ ],
  "usage": {
    "prompt_tokens": 120,
    "completion_tokens": 80,
    "cost_usd": 0.0031
  },
  "routing": {
    "requested_model": "auto",
    "resolved_provider": "anthropic",
    "resolved_model": "claude-opus-4-8",
    "goal": "best_quality",
    "reason": "highest quality score (96)"
  }
}`;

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

// --- Page ------------------------------------------------------------------

const LEGACY_PAGE_HASH: Record<string, string> = {
  providers: "openai",
  reliability: "retry",
  "dashboard-overview": "quickstart",
  playground: "quickstart",
  "compare-models": "quickstart",
  "request-logs-ui": "log-fields",
  "roles-and-access": "quickstart",
  team: "quickstart",
  account: "quickstart",
  setup: "quickstart",
  install: "quickstart",
  configure: "quickstart",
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
        title="Quick Start"
        description="Four steps from dashboard setup to your first completion."
      >
        <div className="flex flex-col gap-6">
          <Step n={1} title="Configure Axion">
            Select an organization in the dashboard, then an administrator adds
            AI provider credentials and creates a Gateway API key.
            <CodeBlock language="text" code={QUICKSTART_CONFIGURE} />
          </Step>

          <Step n={2} title="Install the OpenAI SDK">
            <CodeBlock language="bash" code={QUICKSTART_INSTALL} />
          </Step>

          <Step n={3} title="Point your SDK to Axion">
            <CodeBlock language="typescript" code={QUICKSTART_CLIENT} />
          </Step>

          <Step n={4} title="Make your first request">
            <CodeBlock language="typescript" code={QUICKSTART_REQUEST} />
          </Step>
        </div>

        <p className="text-sm font-semibold text-foreground">That&apos;s it.</p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Your application now automatically benefits from:
        </p>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FeatureItem title="Intelligent model routing">
            Route with <code className="font-mono">model: &quot;auto&quot;</code>{" "}
            and feature-based policies.
          </FeatureItem>
          <FeatureItem title="Multi-provider support">
            OpenAI and Anthropic through one SDK and one gateway key.
          </FeatureItem>
          <FeatureItem title="Automatic retries and fallbacks">
            Transient failures are retried; optional cross-provider failover.
          </FeatureItem>
          <FeatureItem title="Guardrails and policy enforcement">
            PII, injection, and budget controls at the edge.
          </FeatureItem>
          <FeatureItem title="Request logging and observability">
            Every call is logged with metadata, latency, and cost.
          </FeatureItem>
          <FeatureItem title="Cost tracking and analytics">
            Per-request <code className="font-mono">cost_usd</code> in the API
            response and in your logs.
          </FeatureItem>
        </ul>
        <p className="text-sm font-medium text-foreground">
          No SDK rewrites. No vendor lock-in.
        </p>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="first-chat"
        title="Your first chat completion"
        description="Send your first request through Axion using the official OpenAI SDK. The response is fully OpenAI-compatible, with the addition of usage.cost_usd so you can track the cost of every successful request automatically."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Configure the client
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Point the official OpenAI SDK at your Axion gateway.
          </p>
          <CodeBlock language="typescript" code={FIRST_CHAT_CLIENT} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Send a chat completion
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The request is identical to calling OpenAI directly.
          </p>
          <CodeBlock language="typescript" code={FIRST_CHAT_COMPLETION} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Read request cost
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion automatically adds <code className="font-mono">cost_usd</code>{" "}
            to the <code className="font-mono">usage</code> object, allowing you
            to read the cost of each request directly from the response.
          </p>
          <CodeBlock language="typescript" code={FIRST_CHAT_COST} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Response compatibility
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion returns the same response shape as the OpenAI API, including:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <code className="font-mono">choices</code>
            </li>
            <li>
              <code className="font-mono">message</code>
            </li>
            <li>
              <code className="font-mono">finish_reason</code>
            </li>
            <li>
              <code className="font-mono">usage</code>
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The only addition is:
          </p>
          <ul className="ml-5 list-disc text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <code className="font-mono">usage.cost_usd</code> &mdash; the
              estimated cost of the request in USD.
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="streaming"
        title="Streaming responses"
        description="Stream AI responses exactly as you would with the OpenAI SDK. Enable stream: true, iterate over the response, and Axion handles provider compatibility, token usage, and streaming telemetry automatically."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Configure the client
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use the same OpenAI-compatible client as non-streaming requests.
          </p>
          <CodeBlock language="typescript" code={FIRST_CHAT_CLIENT} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Stream a response
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Enable <code className="font-mono">stream: true</code> and iterate
            over the response.
          </p>
          <CodeBlock language="typescript" code={STREAMING_REQUEST} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            That&apos;s all you need to stream responses through Axion.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            OpenAI-compatible streaming
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application always receives the standard OpenAI streaming
            response format, regardless of which AI provider is selected.
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>OpenAI streams are passed through unchanged.</li>
            <li>
              Anthropic streams are translated into the OpenAI streaming format.
            </li>
            <li>
              Your existing <code className="font-mono">for await...of</code>{" "}
              loop works without modification.
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Automatic usage tracking
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion automatically enables usage reporting for streaming requests
            when needed and captures the final token counts after the stream
            completes.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No additional configuration is required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Streaming cost information
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Unlike non-streaming requests, the response body cannot include{" "}
            <code className="font-mono">cost_usd</code> because tokens are
            delivered incrementally.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Instead, Axion emits a{" "}
            <code className="font-mono">gateway_metadata</code> Server-Sent
            Event containing:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <code className="font-mono">cost_usd</code>
            </li>
            <li>Prompt tokens</li>
            <li>Completion tokens</li>
            <li>Total tokens</li>
            <li>Cached tokens (when available)</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Example:</p>
          <CodeBlock language="text" code={GATEWAY_METADATA_SSE} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Provider behavior
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Provider</th>
                  <th className="px-4 py-2 font-medium">Streaming behavior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    OpenAI
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Streams are passed through unchanged. Standard OpenAI SDKs
                    stop reading after <code className="font-mono">data: [DONE]</code>
                    , so they won&apos;t receive the optional{" "}
                    <code className="font-mono">gateway_metadata</code> event.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Anthropic
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Streams are translated into the OpenAI format. The{" "}
                    <code className="font-mono">gateway_metadata</code> event is
                    emitted before <code className="font-mono">data: [DONE]</code>
                    , making it available to compliant SSE clients.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Notes</h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Streaming uses the same OpenAI SDK as non-streaming requests.</li>
            <li>No changes are required to your streaming code.</li>
            <li>Token usage is captured automatically.</li>
            <li>Responses remain OpenAI-compatible across supported providers.</li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="openai"
        title="OpenAI"
        description="Use OpenAI models through Axion with the official OpenAI SDK. Requests, responses, and streaming remain fully OpenAI-compatible, while Axion adds routing, observability, cost tracking, and reliability."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Getting started
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Store your OpenAI API key in the Axion dashboard.
          </p>
          <CodeBlock language="text" code={OPENAI_PROVIDER_NAV} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application authenticates with an Axion Gateway API key, not
            your OpenAI API key.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Make your first request
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use the official OpenAI SDK exactly as you normally would.
          </p>
          <CodeBlock language="typescript" code={OPENAI_FIRST_REQUEST} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No request or response changes are required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Routing</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion automatically routes OpenAI model names to the OpenAI
            provider.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Supported patterns include:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <code className="font-mono">gpt-*</code>
            </li>
            <li>
              <code className="font-mono">o*</code>
            </li>
            <li>
              <code className="font-mono">chatgpt-*</code>
            </li>
            <li>
              Legacy models such as <code className="font-mono">davinci-*</code>{" "}
              and <code className="font-mono">babbage-*</code>
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            To explicitly route a request to OpenAI, prefix the model name:
          </p>
          <p className="font-mono text-sm text-zinc-700 dark:text-zinc-300">
            openai/gpt-4o-mini
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The prefix is removed before the request reaches OpenAI.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Supported features
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            OpenAI requests retain their native behavior while gaining
            Axion&apos;s production features.
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>OpenAI-compatible request and response format</li>
            <li>Streaming support</li>
            <li>Intelligent routing</li>
            <li>Automatic retries and fallbacks</li>
            <li>Cost tracking</li>
            <li>Request logging</li>
            <li>Guardrails</li>
            <li>Observability</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            OpenAI headers
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion forwards the following OpenAI headers unchanged:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <code className="font-mono">OpenAI-Organization</code>
            </li>
            <li>
              <code className="font-mono">OpenAI-Project</code>
            </li>
            <li>
              <code className="font-mono">OpenAI-Beta</code>
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Example:</p>
          <CodeBlock language="typescript" code={OPENAI_HEADERS_TS} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Custom request tagging should use the{" "}
            <a
              href="#metadata"
              className="font-medium underline underline-offset-2"
            >
              metadata
            </a>{" "}
            field instead of custom HTTP headers.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Reasoning models
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion fully supports OpenAI reasoning models such as the o-series and
            GPT-5 models.
          </p>
          <CodeBlock language="typescript" code={REASONING_TS} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Request Logs automatically record:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Reasoning tokens</li>
            <li>Cached prompt tokens</li>
            <li>Request cost</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Reasoning tokens are already included in output billing and are
            exposed separately for observability.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Prompt caching
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When OpenAI serves prompt cache hits, Axion automatically records:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Cached input tokens</li>
            <li>Reduced cached token cost</li>
            <li>Total request cost</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No additional configuration is required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Long-running requests
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Reasoning models may take longer to complete.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion supports requests up to 5 minutes by default. Increase the
            gateway timeout if your workload requires longer-running requests.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#streaming"
                className="font-medium underline underline-offset-2"
              >
                Streaming Responses
              </a>
            </li>
            <li>
              <a
                href="#cost-calculation"
                className="font-medium underline underline-offset-2"
              >
                Cost Calculation
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
            <li>
              <a
                href="#auto-routing"
                className="font-medium underline underline-offset-2"
              >
                Intelligent Routing
              </a>
            </li>
            <li>
              <a
                href="#anthropic"
                className="font-medium underline underline-offset-2"
              >
                Anthropic
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="anthropic"
        title="Anthropic"
        description="Use Claude models through the official OpenAI SDK. Axion automatically translates OpenAI-compatible requests into Anthropic's Messages API, so your application doesn't need a separate Anthropic SDK."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Getting started
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Add your Anthropic API key to Axion.
          </p>
          <CodeBlock language="text" code={ANTHROPIC_PROVIDER_NAV} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application authenticates using an Axion Gateway API key, not
            your Anthropic API key.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Make your first request
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use the OpenAI SDK exactly as you would with OpenAI.
          </p>
          <CodeBlock language="typescript" code={ANTHROPIC_FIRST_REQUEST} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No Anthropic SDK is required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How translation works
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion automatically translates between the OpenAI Chat Completions
            API and Anthropic&apos;s Messages API.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The following features are translated automatically:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Messages</li>
            <li>System prompts</li>
            <li>Vision inputs</li>
            <li>Tool calling</li>
            <li>Streaming responses</li>
            <li>Token usage</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application always works with the OpenAI request and response
            format.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Anthropic-specific features
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Claude-specific options can be passed through{" "}
            <code className="font-mono">provider_options.anthropic</code>.
          </p>
          <CodeBlock language="typescript" code={ANTHROPIC_PROVIDER_OPTIONS} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This allows you to use Anthropic features without leaving the OpenAI
            SDK.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Routing</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Any model beginning with:
          </p>
          <p className="font-mono text-sm text-zinc-700 dark:text-zinc-300">
            claude-*
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            is routed automatically to Anthropic.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            To explicitly select Anthropic, prefix the model:
          </p>
          <p className="font-mono text-sm text-zinc-700 dark:text-zinc-300">
            anthropic/claude-sonnet-4-6
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The prefix is removed before the request reaches Anthropic.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Translation differences
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Most OpenAI requests translate automatically, but a few behaviors
            differ.
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Feature</th>
                  <th className="px-4 py-2 font-medium">Behavior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Temperature
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Automatically clamped to Anthropic&apos;s supported range
                    (0–1).
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    JSON mode
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Best-effort translation using system prompting.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    max_tokens
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Uses <code className="font-mono">max_tokens</code>, or{" "}
                    <code className="font-mono">max_completion_tokens</code> if
                    that is what you sent. Defaults to 4096 if both are omitted.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Empty messages
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Rejected with a 400 validation error before calling Anthropic.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Stop reasons
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Mapped to OpenAI-compatible values.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Prompt caching
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Requires Anthropic cache_control markers.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Unsupported OpenAI parameters
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The following OpenAI-only parameters are ignored when routing to
            Anthropic:
          </p>
          <ul className="ml-5 list-disc space-y-1 font-mono text-sm text-zinc-600 dark:text-zinc-400">
            <li>seed</li>
            <li>logprobs</li>
            <li>n</li>
            <li>parallel_tool_calls</li>
            <li>frequency_penalty</li>
            <li>presence_penalty</li>
            <li>logit_bias</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            These options are not supported by Anthropic and cannot be
            translated.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Prompt caching
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Prompt caching works differently on Anthropic.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Unlike OpenAI, Claude requires explicit cache_control markers.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If you want to use Anthropic prompt caching, configure it through{" "}
            <code className="font-mono">provider_options.anthropic</code>.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Supported features
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion adds the same production capabilities to Claude requests as
            every other provider:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Request logging</li>
            <li>Cost tracking</li>
            <li>Streaming</li>
            <li>Intelligent routing</li>
            <li>Reliability</li>
            <li>Guardrails</li>
            <li>Observability</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#openai"
                className="font-medium underline underline-offset-2"
              >
                OpenAI
              </a>
            </li>
            <li>
              <a
                href="#streaming"
                className="font-medium underline underline-offset-2"
              >
                Streaming Responses
              </a>
            </li>
            <li>
              <a
                href="#cost-calculation"
                className="font-medium underline underline-offset-2"
              >
                Cost Calculation
              </a>
            </li>
            <li>
              <a
                href="#auto-routing"
                className="font-medium underline underline-offset-2"
              >
                Intelligent Routing
              </a>
            </li>
            <li>Provider Options</li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="retry"
        title="Retry"
        description="Automatically retry transient AI provider failures without changing your application code. Retries are enabled by default and help recover from temporary errors such as rate limits and provider outages."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every request is automatically retried when the provider returns:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>HTTP 429 (Rate Limited)</li>
            <li>
              HTTP 5xx (except{" "}
              <code className="font-mono">501 Not Implemented</code>)
            </li>
            <li>
              Transient network errors (connection reset, timeout, or aborted
              connection)
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion uses exponential backoff with jitter and automatically honors
            the provider&apos;s <code className="font-mono">Retry-After</code>{" "}
            header when available.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No configuration is required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Configure retries
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Override the default retry behavior for an individual request.
          </p>
          <CodeBlock language="typescript" code={RETRY_CONFIGURE} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Configuration
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Option</th>
                  <th className="px-4 py-2 font-medium">Default</th>
                  <th className="px-4 py-2 font-medium">Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    retry.maxAttempts
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    3
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    1–5
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Values outside the supported range are automatically clamped.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How retries work
          </h3>
          <CodeBlock language="text" code={RETRY_FLOW} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Gateway-only option
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            <code className="font-mono">retry</code> is an Axion extension and
            is not part of the official OpenAI API.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When using TypeScript, you may need a type assertion until your
            project includes Axion-specific types.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#fallback"
                className="font-medium underline underline-offset-2"
              >
                Fallback
              </a>
            </li>
            <li>
              <a
                href="#timeout"
                className="font-medium underline underline-offset-2"
              >
                Timeouts
              </a>
            </li>
            <li>
              <a
                href="#circuit-breaker"
                className="font-medium underline underline-offset-2"
              >
                Circuit Breaker
              </a>
            </li>
            <li>Reliability</li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="fallback"
        title="Fallback"
        description="Automatically switch to another AI model when the primary provider cannot complete a request. Fallback helps keep your application available during provider outages, rate limits, and transient failures."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When the primary request fails after all retry attempts are
            exhausted, Axion automatically retries the same request against the
            next configured fallback target.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Fallback occurs only for transient failures, including:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>HTTP 429 (Rate Limited)</li>
            <li>
              HTTP 5xx (except{" "}
              <code className="font-mono">501 Not Implemented</code>)
            </li>
            <li>Network errors</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No changes to your application code are required.
          </p>
          <Callout tone="info" title="Per-request only">
            Fallback is configured on each request body. There is no
            organization-wide default fallback in the dashboard today—enable it
            in your application code for production traffic that needs it.
          </Callout>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Configure fallback
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Enable fallback and provide an ordered list of backup models.
          </p>
          <CodeBlock language="typescript" code={FALLBACK_CONFIGURE} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How fallback works
          </h3>
          <CodeBlock language="text" code={FALLBACK_FLOW} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Configuration
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Option</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    enabled
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Enables automatic failover.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    targets
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Ordered list of fallback provider/model pairs.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Maximum targets
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    5
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Targets are attempted in the order they are defined.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            When fallback occurs
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Fallback is triggered only after retries are exhausted for transient
            failures, including:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Rate limits (429)</li>
            <li>Provider errors (5xx)</li>
            <li>Network failures</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Permanent client errors such as 400, 401, 403, and 404 are returned
            immediately because retrying another provider will not resolve
            invalid requests or authentication problems.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Streaming behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Fallback only occurs before the response begins.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Once streaming starts, the gateway cannot switch providers because
            part of the response has already been sent to the client.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Skipped targets
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion automatically skips fallback targets that:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Don&apos;t have a configured provider key</li>
            <li>Reference an unsupported provider</li>
            <li>Reference an unknown model</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Skipped targets do not stop the fallback chain.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Request logging
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each fallback attempt is recorded independently in Request Logs.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            You&apos;ll see:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Initial request</li>
            <li>Retry attempts</li>
            <li>Fallback attempts</li>
            <li>Final successful or failed request</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This provides a complete audit trail for every failover.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Billing considerations
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Fallback may execute the same request more than once.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            For example, if a provider generates tokens but the connection fails
            before the response reaches your application, the retry or fallback
            request may also be processed by another provider.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            In these cases, both providers may bill for the work they performed.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This behavior is common across systems that implement automatic
            retries and failover. Consider it when configuring fallback for
            expensive models.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#retry"
                className="font-medium underline underline-offset-2"
              >
                Retry
              </a>
            </li>
            <li>
              <a
                href="#timeout"
                className="font-medium underline underline-offset-2"
              >
                Timeout
              </a>
            </li>
            <li>
              <a
                href="#circuit-breaker"
                className="font-medium underline underline-offset-2"
              >
                Circuit Breaker
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="timeout"
        title="Timeout"
        description="Control how long Axion waits for AI providers to respond. Configure a timeout for the entire request or limit how long a single provider attempt can run."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every request has a maximum execution time.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            By default:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Setting</th>
                  <th className="px-4 py-2 font-medium">Default</th>
                  <th className="px-4 py-2 font-medium">Maximum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    totalMs
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    300 seconds
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    600 seconds
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    perAttemptMs
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    150 seconds*
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    totalMs
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            *<code className="font-mono">perAttemptMs</code> only applies when
            retries or fallback attempts are possible. A single provider request
            uses the full <code className="font-mono">totalMs</code> by default.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Configure timeouts
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Override the default timeout for an individual request.
          </p>
          <CodeBlock language="typescript" code={TIMEOUT_CONFIGURE} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Timeout settings are handled entirely by Axion and are never
            forwarded to the AI provider.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Understanding the timeouts
          </h3>
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">totalMs</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                The maximum time allowed for the entire request, including:
              </p>
              <ul className="ml-5 mt-1 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                <li>Initial provider request</li>
                <li>Retry attempts</li>
                <li>Fallback providers</li>
              </ul>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Once this deadline is reached, the request ends.
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                perAttemptMs
              </p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                The maximum time allowed for a single provider attempt.
              </p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                This prevents one slow provider from consuming the entire request
                budget before retries or fallback providers have a chance to run.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How it works
          </h3>
          <CodeBlock language="text" code={TIMEOUT_FLOW} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Streaming behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            For streaming responses:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <code className="font-mono">perAttemptMs</code> ends once response
              headers are received.
            </li>
            <li>
              The remainder of the stream is governed by{" "}
              <code className="font-mono">totalMs</code>.
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This allows long-running streams to continue without being
            interrupted by the per-attempt timeout.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Timeout responses
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If the timeout is exceeded, Axion returns:
          </p>
          <p className="font-mono text-sm text-zinc-700 dark:text-zinc-300">
            HTTP 504 Gateway Timeout
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If additional fallback targets remain, Axion automatically moves to
            the next provider before returning an error.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Best practices
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              Keep your application&apos;s HTTP client timeout greater than or
              equal to <code className="font-mono">totalMs</code>.
            </li>
            <li>Increase totalMs for long-running reasoning models.</li>
            <li>
              Use perAttemptMs when you want faster failover to backup
              providers.
            </li>
            <li>
              Leave the defaults unless your workload has specific latency
              requirements.
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#retry"
                className="font-medium underline underline-offset-2"
              >
                Retry
              </a>
            </li>
            <li>
              <a
                href="#fallback"
                className="font-medium underline underline-offset-2"
              >
                Fallback
              </a>
            </li>
            <li>
              <a
                href="#circuit-breaker"
                className="font-medium underline underline-offset-2"
              >
                Circuit Breaker
              </a>
            </li>
            <li>Reliability</li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="circuit-breaker"
        title="Circuit Breaker"
        description="Prevent repeated requests to unhealthy AI providers. When a provider experiences repeated server errors, timeouts, or network failures, Axion temporarily marks it as unhealthy and automatically routes requests to a healthy fallback provider when available."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Circuit Breaker is enabled automatically for every request.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No configuration is required.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When a provider repeatedly fails, Axion:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Temporarily marks the provider as unhealthy</li>
            <li>Skips it for 5 minutes</li>
            <li>Automatically uses a fallback provider (if configured)</li>
            <li>Restores the provider once it recovers</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Configure fallback
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Circuit Breaker works best with fallback providers.
          </p>
          <CodeBlock language="typescript" code={CB_FALLBACK_CONFIGURE} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How it works
          </h3>
          <CodeBlock language="text" code={CB_FLOW} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            When the circuit opens
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The circuit opens after retries are exhausted for:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>HTTP 5xx responses (except 501)</li>
            <li>Request timeouts</li>
            <li>Network failures</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The circuit does not open for:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>429 Rate Limits</li>
            <li>401 Unauthorized</li>
            <li>403 Forbidden</li>
            <li>Other 4xx client errors</li>
            <li>Quota exceeded errors</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Automatic recovery
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            After five minutes, Axion allows requests to reach the provider
            again.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            A successful request immediately closes the circuit and returns the
            provider to normal operation.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No manual intervention is required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Without fallback
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If no fallback provider is configured:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>The circuit still tracks provider health.</li>
            <li>Requests continue to use the primary provider.</li>
            <li>
              Recovery is detected automatically when the provider responds
              successfully.
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Fallback is recommended for the best availability.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Request Logs
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Circuit Breaker activity is recorded in Request Logs.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Skipped providers include:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Field</th>
                  <th className="px-4 py-2 font-medium">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    status
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    error
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    error_type
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    circuit_open
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    latency_ms
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    0
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This makes it easy to identify when requests were rerouted because a
            provider was unavailable.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Quick reference
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Property</th>
                  <th className="px-4 py-2 font-medium">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Enabled by default
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Yes
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Supported providers
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    OpenAI, Anthropic
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Circuit duration
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    5 minutes
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Shared state
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Per gateway instance
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Persists across restarts
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    No
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Requires fallback for automatic rerouting
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Yes
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#retry"
                className="font-medium underline underline-offset-2"
              >
                Retry
              </a>
            </li>
            <li>
              <a
                href="#fallback"
                className="font-medium underline underline-offset-2"
              >
                Fallback
              </a>
            </li>
            <li>
              <a
                href="#timeout"
                className="font-medium underline underline-offset-2"
              >
                Timeout
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
            <li>Reliability</li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="rate-limits"
        title="Provider Rate Limits"
        description="Monitor upstream rate limits and quota usage. Axion forwards provider rate-limit headers, captures them in Request Logs, and helps you diagnose throttling without changing provider behavior."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every response automatically includes the provider&apos;s rate-limit
            headers when available.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion also:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Records a normalized rate-limit snapshot</li>
            <li>Classifies throttling events</li>
            <li>Preserves provider response headers</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No configuration is required.
          </p>
          <Callout tone="info" title="Visibility, not enforcement">
            Axion surfaces provider rate limits so you can monitor them. It does
            not throttle your application&apos;s request rate. Even if remaining
            quota shows 0, Axion still forwards the request to the provider.
          </Callout>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Read rate-limit headers
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use the OpenAI SDK&apos;s{" "}
            <code className="font-mono">.withResponse()</code> helper to access
            response headers.
          </p>
          <CodeBlock language="typescript" code={RATE_LIMIT_READ} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What Axion records
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every request log includes a normalized snapshot of provider
            rate-limit information, including:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Request limits</li>
            <li>Token limits</li>
            <li>Remaining quota</li>
            <li>Reset timestamps</li>
            <li>Retry-After values (when available)</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This makes it easy to investigate throttling and monitor remaining
            capacity across providers.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Supported providers
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Provider</th>
                  <th className="px-4 py-2 font-medium">Headers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    OpenAI
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    x-ratelimit-*
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Anthropic
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    anthropic-ratelimit-*
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion forwards the original provider headers unchanged while storing
            a normalized representation for analytics.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Throttling behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When a provider returns a 429 response:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              Axion classifies the failure as either{" "}
              <code className="font-mono">rate_limit</code> or{" "}
              <code className="font-mono">quota_exceeded</code>.
            </li>
            <li>The event is recorded in Request Logs.</li>
            <li>
              Retry automatically honors the provider&apos;s Retry-After header.
            </li>
            <li>
              Fallback may be used if retries are exhausted and a fallback
              provider is configured.
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Circuit Breaker
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Provider rate limits do not open the Circuit Breaker.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Rate limiting indicates capacity constraints, not provider health.
            The provider remains eligible for future requests once capacity
            becomes available.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#retry"
                className="font-medium underline underline-offset-2"
              >
                Retry
              </a>
            </li>
            <li>
              <a
                href="#fallback"
                className="font-medium underline underline-offset-2"
              >
                Fallback
              </a>
            </li>
            <li>
              <a
                href="#circuit-breaker"
                className="font-medium underline underline-offset-2"
              >
                Circuit Breaker
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="auto-routing"
        title="Intelligent Routing"
        description="Let Axion choose the best AI model for every request. Set model: &quot;auto&quot; and Axion resolves it to the optimal provider and model using the Feature Routing Policies configured in your dashboard."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Every routing decision is recorded in Request Logs for complete
          transparency.
        </p>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How it works
          </h3>
          <ol className="ml-5 list-decimal space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              Your application sends{" "}
              <code className="font-mono">model: &quot;auto&quot;</code>.
            </li>
            <li>
              Optionally tag the request with{" "}
              <code className="font-mono">metadata.feature</code>.
            </li>
            <li>Axion loads the matching Feature Routing Policy.</li>
            <li>The best provider and model are selected automatically.</li>
            <li>The routing decision is stored in Request Logs.</li>
          </ol>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Configure a routing policy
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Create one policy for each application feature.
          </p>
          <CodeBlock language="text" code={AUTO_ROUTING_NAV} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If no matching feature exists, Axion automatically uses your Default
            Routing Policy.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Make a routed request
          </h3>
          <CodeBlock language="typescript" code={AUTO_ROUTING_REQUEST} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            That&apos;s all that&apos;s required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How models are selected
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each Feature Routing Policy can define:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Setting</th>
                  <th className="px-4 py-2 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Pinned Model
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Always use one specific model.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Goal
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Optimize for{" "}
                    <code className="font-mono">cheapest</code>,{" "}
                    <code className="font-mono">fastest</code>,{" "}
                    <code className="font-mono">best_quality</code>, or{" "}
                    <code className="font-mono">balanced</code>.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Required Capabilities
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Require{" "}
                    <code className="font-mono">reasoning</code>,{" "}
                    <code className="font-mono">coding</code>,{" "}
                    <code className="font-mono">vision</code>, or{" "}
                    <code className="font-mono">tools</code>.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Preferred Providers
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Prefer specific AI providers when possible.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Preferred Models
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Prefer specific models when multiple options qualify.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Input Token Rule
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Automatically switch models for large prompts.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Routing priority
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion evaluates policies in the following order:
          </p>
          <CodeBlock language="text" code={AUTO_ROUTING_PRIORITY} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            A valid pinned model takes priority over every other routing rule.
            If the pinned model is unknown or you have no key for that provider,
            Axion skips the pin and continues with the remaining rules. An empty
            required-capabilities list is ignored.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If no feature is supplied:
          </p>
          <CodeBlock language="json" code={AUTO_ROUTING_DEFAULT} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion uses:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>The Default Routing Policy</li>
            <li>
              A built-in balanced strategy if no default policy exists
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This means <code className="font-mono">model: &quot;auto&quot;</code>{" "}
            always produces a routing decision.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Inspect routing decisions
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every routed request records:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Requested model</li>
            <li>Selected provider</li>
            <li>Selected model</li>
            <li>Routing goal</li>
            <li>Routing reason</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Example:</p>
          <CodeBlock language="json" code={AUTO_ROUTING_LOG_EXAMPLE} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This makes every routing decision fully auditable.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Routing decision in the response
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            You don&apos;t have to open the dashboard to see how a request was
            routed. When you send{" "}
            <code className="font-mono">model: &quot;auto&quot;</code>, Axion
            returns a <code className="font-mono">routing</code> object alongside
            the completion so your application can log or react to the decision.
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <span className="font-medium text-foreground">Non-streaming</span>
              &nbsp;&mdash; a top-level{" "}
              <code className="font-mono">routing</code> field on the
              chat-completion JSON.
            </li>
            <li>
              <span className="font-medium text-foreground">Streaming</span>
              &nbsp;&mdash; a <code className="font-mono">routing</code> object
              inside the{" "}
              <code className="font-mono">gateway_metadata</code> SSE event.
            </li>
          </ul>
          <CodeBlock language="json" code={ROUTING_RESPONSE_OBJECT} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The <code className="font-mono">routing</code> object is only present
            for <code className="font-mono">model: &quot;auto&quot;</code>{" "}
            requests&mdash;it is omitted when you request a concrete model. When
            a pinned model or input-token rule decides the route,{" "}
            <code className="font-mono">goal</code> reflects that (for example{" "}
            <code className="font-mono">&quot;pinned_model&quot;</code> or{" "}
            <code className="font-mono">&quot;input_token&quot;</code>).
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Live quality &amp; performance ranking
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The <code className="font-mono">quality</code>,{" "}
            <code className="font-mono">latency</code>, and{" "}
            <code className="font-mono">balanced</code> goals rank models using
            live metrics aggregated from recent traffic across the platform, not
            just static catalog defaults. This live quality signal is separate
            from per-request{" "}
            <a
              href="#response-score"
              className="font-medium underline underline-offset-2"
            >
              Response Score
            </a>{" "}
            and the org{" "}
            <a
              href="#quality-score"
              className="font-medium underline underline-offset-2"
            >
              AI Quality Score
            </a>
            .
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              Latency and reliability come from recent request volume; until a
              model has enough traffic, Axion falls back to catalog defaults.
            </li>
            <li>
              The quality signal is derived from{" "}
              <a
                href="#hallucination"
                className="font-medium underline underline-offset-2"
              >
                Hallucination Detection
              </a>{" "}
              confidence, so enabling it sharpens quality-based routing.
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If live metrics are unavailable, routing fails open to sensible
            defaults&mdash;a request is never blocked because a metric is
            missing.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Provider requirements
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Intelligent Routing only selects providers with configured API keys.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If a provider isn&apos;t connected, it is automatically excluded
            from routing.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <Link
                href="/dashboard/routing-policies"
                className="font-medium underline underline-offset-2"
              >
                Feature Routing Policies
              </Link>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
            <li>
              <a
                href="#metadata"
                className="font-medium underline underline-offset-2"
              >
                Metadata
              </a>
            </li>
            <li>
              <a
                href="#openai"
                className="font-medium underline underline-offset-2"
              >
                OpenAI
              </a>
            </li>
            <li>
              <a
                href="#anthropic"
                className="font-medium underline underline-offset-2"
              >
                Anthropic
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="metadata"
        title="Tag requests with metadata"
        description="Attach metadata to every AI request to organize logs, filter analytics, attribute costs, and power Prompt Analytics."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Supported metadata
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion persists the following metadata fields for every request:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Field</th>
                  <th className="px-4 py-2 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {[
                  ["env", "Environment (production, staging, local)"],
                  ["feature", "Product feature or workflow"],
                  [
                    "customer_user_id",
                    "Your application's stable user identifier",
                  ],
                  ["prompt_name", "Prompt Analytics grouping"],
                  ["prompt_version", "Prompt Analytics version"],
                ].map(([field, purpose]) => (
                  <tr key={field}>
                    <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                      {field}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {purpose}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            You can send additional metadata keys, but only these fields are
            stored and used by Axion.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Add metadata to a request
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Include a <code className="font-mono">metadata</code> object with
            your request.
          </p>
          <CodeBlock language="typescript" code={METADATA_REQUEST} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What Axion does
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When a request includes metadata, Axion automatically:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Stores supported metadata with the request log</li>
            <li>Enables filtering across Request Logs and Analytics</li>
            <li>
              Attributes usage and cost by environment and feature
            </li>
            <li>
              Powers Prompt Analytics using{" "}
              <code className="font-mono">prompt_name</code> and{" "}
              <code className="font-mono">prompt_version</code>
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion removes all five supported gateway keys (
            <code className="font-mono">env</code>,{" "}
            <code className="font-mono">feature</code>,{" "}
            <code className="font-mono">customer_user_id</code>,{" "}
            <code className="font-mono">prompt_name</code>, and{" "}
            <code className="font-mono">prompt_version</code>) before forwarding
            the request to the AI provider. Any other keys you send are left in
            the request body.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            <code className="font-mono">customer_user_id</code> is stored on each
            request log for your own filtering. Usage analytics roll up by
            environment and feature only—not by customer.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Best practices
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              Use a stable identifier for{" "}
              <code className="font-mono">customer_user_id</code> (database ID,
              UUID, Clerk, Auth0, Firebase UID)
            </li>
            <li>Avoid names and email addresses</li>
            <li>Keep <code className="font-mono">prompt_name</code> stable across prompt revisions</li>
            <li>
              Increment <code className="font-mono">prompt_version</code>{" "}
              whenever the prompt changes
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Validation</h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Up to 16 metadata keys per request</li>
            <li>Keys: 64 characters maximum</li>
            <li>Values: 512 characters maximum</li>
            <li>Primitive values are converted to strings automatically</li>
            <li>Objects, arrays, and null values are ignored</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Provider compatibility
          </h3>
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">OpenAI</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                After Axion strips the five gateway keys, any remaining{" "}
                <code className="font-mono">metadata</code> keys are forwarded
                to OpenAI. OpenAI only persists metadata when you also set{" "}
                <code className="font-mono">store: true</code> on the request—
                Axion does not set this for you.
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Anthropic</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                The OpenAI-style <code className="font-mono">metadata</code>{" "}
                object is not forwarded. Axion stores the supported fields for
                analytics, and Anthropic-specific metadata should be provided
                through{" "}
                <code className="font-mono">
                  provider_options.anthropic.metadata
                </code>
                .
              </p>
            </div>
          </div>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="log-fields"
        title="Request Logs"
        description="Every request sent through Axion is automatically logged with latency, tokens, cost, provider, routing decisions, and errors—giving you complete visibility into your AI traffic without adding request latency."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How it works
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every proxied request creates a request log entry after the response
            has been sent to your application.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Logging runs asynchronously in the background, so it:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Never increases request latency</li>
            <li>Never blocks your application</li>
            <li>Never fails your request if logging fails</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Simply send requests through Axion&mdash;no additional setup is
            required.
          </p>
          <CodeBlock language="typescript" code={LOG_FIELDS_REQUEST} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Viewing logs
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Open the dashboard and navigate to:
          </p>
          <CodeBlock language="text" code={LOG_FIELDS_NAV} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each request includes latency, cost, tokens, provider details,
            routing decisions, retry history, rate limits, and errors.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What&apos;s recorded
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every request log includes:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Field</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {[
                  ["Provider", "OpenAI, Anthropic, etc."],
                  ["Model", "Model that served the request"],
                  ["Status", "Success or failure"],
                  [
                    "Latency",
                    "Time spent waiting on the AI provider (not gateway overhead). Shown as 0 if the request failed before the upstream call.",
                  ],
                  [
                    "Tokens",
                    "Input, output, cached, cache-creation (Anthropic), reasoning, and total",
                  ],
                  ["Cost", "Estimated request cost (USD)"],
                  [
                    "Metadata",
                    "Environment, feature, customer, prompt tags",
                  ],
                  [
                    "Response Score",
                    "Per-response quality score (0–100) on successful Chat Completions",
                  ],
                  [
                    "Hallucination",
                    "Confidence, risk, and explanation when evaluation ran",
                  ],
                  ["Errors", "Normalized error information"],
                  ["Request ID", "Upstream provider request identifier"],
                ].map(([field, description]) => (
                  <tr key={field}>
                    <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {field}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Intelligent Routing
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When using:
          </p>
          <CodeBlock language="json" code={AUTO_ROUTING_LOG_JSON} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion additionally records:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Selected provider</li>
            <li>Selected model</li>
            <li>Routing goal</li>
            <li>Routing decision</li>
            <li>Routing explanation</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This makes every routing decision fully auditable.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Cost Governance
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If Cost Governance is enabled, request logs also include:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Budget limit</li>
            <li>Current budget usage</li>
            <li>Applied budget policy</li>
            <li>Budget action taken</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Rate limits
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Whenever the provider exposes rate-limit information, Axion
            records:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Request limits</li>
            <li>Token limits</li>
            <li>Remaining quota</li>
            <li>Reset timestamps</li>
            <li>Retry-after values</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This makes it easy to diagnose throttling and capacity issues.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Errors</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Failed requests include normalized error information for analytics.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Examples include:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Rate limit</li>
            <li>Quota exceeded</li>
            <li>Token / context-length limit</li>
            <li>Timeout</li>
            <li>Network error</li>
            <li>Provider error (upstream 5xx)</li>
            <li>Upstream client error (other upstream 4xx)</li>
            <li>Invalid request</li>
            <li>Configuration error</li>
            <li>Circuit breaker open</li>
            <li>Client disconnected</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Streaming requests
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            For streaming responses, Axion automatically captures the final
            token usage from the completed stream.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No additional configuration is required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Performance</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Request logging is completely asynchronous.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            After your response is returned, Axion schedules the log write in
            the background.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This means:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Logging never increases request latency.</li>
            <li>Database slowdowns never delay API responses.</li>
            <li>Logging failures never affect client requests.</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Under extreme database pressure or during shutdown, a log entry may
            be dropped to protect gateway performance. This only affects
            observability&mdash;the client response has already been delivered
            successfully.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Guardrails</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Requests blocked by Guardrails before reaching an AI provider are
            not recorded in Request Logs.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Instead, they appear in the{" "}
            <Link
              href="/dashboard/guardrails"
              className="font-medium underline underline-offset-2"
            >
              Guardrails
            </Link>{" "}
            dashboard under Recent Violations.
          </p>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="cost-calculation"
        title="Cost calculation"
        description="Axion automatically calculates the cost of every request using provider token usage and model pricing. The calculated cost_usd is returned in API responses and stored in Request Logs, so you always see the same value everywhere."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How it works
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Cost is calculated automatically for every successful request.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No configuration is required.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion uses:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Input tokens</li>
            <li>Output tokens</li>
            <li>Cached input tokens (when supported)</li>
            <li>Model-specific pricing</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The result is returned as{" "}
            <code className="font-mono">usage.cost_usd</code> and stored with
            the request log.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Reading request cost
          </h3>
          <p className="text-sm font-medium text-foreground">Non-streaming</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            <code className="font-mono">cost_usd</code> is included directly in
            the response.
          </p>
          <CodeBlock language="typescript" code={COST_READ_NON_STREAMING} />
          <p className="text-sm font-medium text-foreground">Streaming</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Streaming responses return cost through the{" "}
            <code className="font-mono">gateway_metadata</code> Server-Sent
            Event after the stream completes.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            See{" "}
            <a href="#streaming" className="font-medium underline underline-offset-2">
              Streaming responses
            </a>{" "}
            for details.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Token types
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion uses the following token categories when calculating request
            cost.
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Token</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {[
                  ["Input", "Prompt tokens sent to the model"],
                  ["Output", "Completion tokens returned by the model"],
                  [
                    "Cached Input",
                    "Prompt tokens served from the provider cache (billed at a reduced rate)",
                  ],
                  [
                    "Cache Creation",
                    "Anthropic tokens written to the prompt cache, billed at a premium (5-minute cache at 1.25×, 1-hour cache at 2× the input rate)",
                  ],
                  [
                    "Reasoning",
                    "Hidden reasoning tokens (included in output billing)",
                  ],
                ].map(([token, description]) => (
                  <tr key={token}>
                    <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {token}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Anthropic prompt-cache <em>writes</em> (cache-creation tokens) are
            tracked and billed at a premium&mdash;5-minute cache writes at 1.25×
            and 1-hour cache writes at 2× the input rate&mdash;and are included
            in <code className="font-mono">cost_usd</code>. Cache{" "}
            <em>reads</em> are billed at the reduced cached-input rate.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Cost formula
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Both OpenAI and Anthropic use the same calculation model.
          </p>
          <CodeBlock language="text" code={COST_FORMULA} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The cache discount differs by provider:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Provider</th>
                  <th className="px-4 py-2 font-medium">Cached Input Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    OpenAI
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ~50% of input price
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Anthropic
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ~10% of input price
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The final value is rounded to six decimal places before being
            returned.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Examples</h3>
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">OpenAI</p>
              <CodeBlock language="text" code={COST_EXAMPLE_OPENAI} />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Anthropic</p>
              <CodeBlock language="text" code={COST_EXAMPLE_ANTHROPIC} />
            </div>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The examples illustrate how cached tokens reduce request cost.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            When cost is unavailable
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            <code className="font-mono">cost_usd</code> is null when:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              The model doesn&apos;t exist in Axion&apos;s pricing table.
            </li>
            <li>
              The request fails before any billable tokens are generated.
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If billable tokens were produced before an error occurred, Axion
            still calculates and returns the request cost.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Provider differences
          </h3>
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">OpenAI</p>
              <ul className="ml-5 mt-1 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                <li>
                  Cached prompt tokens are billed at approximately 50% of the
                  normal input price.
                </li>
                <li>Reasoning tokens are included in output billing.</li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Anthropic</p>
              <ul className="ml-5 mt-1 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                <li>
                  Cached prompt reads are billed at approximately 10% of the
                  normal input price.
                </li>
                <li>
                  Cache creation tokens (prompt-cache writes) are billed at a
                  premium—5-minute writes at 1.25× and 1-hour writes at 2× the
                  input rate—and are included in{" "}
                  <code className="font-mono">cost_usd</code>.
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Pricing data
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion periodically synchronizes its pricing table with provider
            pricing.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            For billing-critical applications, always verify current pricing
            against the provider&apos;s official pricing pages.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Unknown models return <code className="font-mono">cost_usd = null</code>{" "}
            until pricing information is available.
          </p>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="payload-logging"
        title="Request & Response Payload Logging"
        description="Store complete request and response bodies alongside request logs for debugging, auditing, and development. Payload logging is disabled by default to protect privacy and reduce storage costs."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Enable payload logging
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            An organization administrator can enable payload logging from the
            dashboard.
          </p>
          <CodeBlock language="text" code={PAYLOAD_LOGGING_NAV} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Changes typically take effect within 60 seconds.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            View captured payloads
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Once enabled, continue sending requests as normal.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Open any request in{" "}
            <Link
              href="/dashboard/request-logs"
              className="font-medium underline underline-offset-2"
            >
              Request Logs
            </Link>{" "}
            and select the Payload tab to inspect the original request and
            response.
          </p>
          <CodeBlock language="typescript" code={PAYLOAD_LOGGING_REQUEST} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What gets stored
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When payload logging is enabled, Axion stores:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Payload</th>
                  <th className="px-4 py-2 font-medium">Contents</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Request
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Messages, prompts, parameters, and supported metadata
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Response
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Full OpenAI-compatible response body or streaming payload
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every payload is linked to its corresponding Request Log.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Streaming requests
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Streaming responses are stored as raw Server-Sent Events (SSE).
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            To prevent excessive storage usage:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Responses are limited to 2 MB</li>
            <li>Larger streams are automatically truncated</li>
            <li>Truncated payloads are marked accordingly</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Organization-wide setting
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Payload logging is:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Enabled by organization administrators</li>
            <li>Applied to all Gateway API keys</li>
            <li>Disabled by default</li>
            <li>Effective for new requests only</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Disabling payload logging stops future payload capture but does not
            remove previously stored payloads.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Privacy considerations
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Request and response payloads may contain:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>User prompts</li>
            <li>AI responses</li>
            <li>Personal information</li>
            <li>Confidential business data</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Only enable payload logging if your organization is comfortable
            retaining this information.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Storage behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Payloads are stored separately from Request Logs.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This keeps analytics fast while allowing payloads to be managed
            independently. Removing a request log also removes its associated
            payload.
          </p>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="request-id"
        title="Read Request IDs"
        description="Every response returned by Axion includes request identifiers that help you trace requests across Axion and AI providers."
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Use these IDs when debugging issues, contacting Axion support, or
          escalating requests to OpenAI or Anthropic.
        </p>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Read request IDs
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use the OpenAI SDK&apos;s{" "}
            <code className="font-mono">.withResponse()</code> helper to access
            the response headers.
          </p>
          <CodeBlock language="typescript" code={REQUEST_ID_READ} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Response headers
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Header</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    x-gateway-request-id
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Axion request ID. Matches the Request Log entry and should
                    be included when contacting Axion support.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    x-request-id
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    OpenAI request ID returned by the upstream provider.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    request-id
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Anthropic request ID returned by the upstream provider.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Request tracing
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every request receives a unique Axion request ID.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The same ID is:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Returned in the response headers</li>
            <li>Stored in Request Logs</li>
            <li>Used by Axion support for troubleshooting</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When a provider returns its own request ID, Axion forwards it
            unchanged so you can reference the original request when contacting
            the provider.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            When to use each ID
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Use case</th>
                  <th className="px-4 py-2 font-medium">Request ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Debugging in Axion
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    x-gateway-request-id
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Finding a request in Request Logs
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    x-gateway-request-id
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Contacting Axion support
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    x-gateway-request-id
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Contacting OpenAI support
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    x-request-id
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Contacting Anthropic support
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    request-id
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>{" "}
              — View request details in the dashboard.
            </li>
            <li>
              <a
                href="#rate-limits"
                className="font-medium underline underline-offset-2"
              >
                Rate Limits
              </a>{" "}
              — Read provider rate-limit headers.
            </li>
            <li>
              <a
                href="#streaming"
                className="font-medium underline underline-offset-2"
              >
                Streaming Responses
              </a>{" "}
              — Streaming request behavior.
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="guardrails"
        title="Guardrails"
        description="Protect every AI request with organization-wide safety, privacy, and compliance policies. Configure Guardrails once in the dashboard, and Axion automatically enforces them across every request. No application changes required."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Guardrails are disabled by default.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Once enabled, every request made with your organization&apos;s
            Gateway API keys is evaluated automatically before reaching the AI
            provider.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No changes to your application code are required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Configure Guardrails
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            An organization administrator configures Guardrails from the
            dashboard.
          </p>
          <CodeBlock language="text" code={GUARDRAILS_NAV} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each policy can be configured independently.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Available Guardrails
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion includes built-in protection for:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Guardrail</th>
                  <th className="px-4 py-2 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    PII Detection
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Detect, mask, or block sensitive information
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Prompt Injection
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Warn or block jailbreak and prompt injection attempts
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Keyword Rules
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Warn or block organization-specific keywords
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Custom Regex Rules
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Match internal identifiers, secrets, and custom patterns
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Maximum Input Tokens
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Reject oversized prompts before they reach the provider
                    (uses a rough character-based estimate, not the
                    provider&apos;s exact token count)
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Content Moderation
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Detect or block unsafe content using OpenAI Moderation
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each guardrail can be configured independently.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Actions</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each guardrail supports one of the following actions:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Action</th>
                  <th className="px-4 py-2 font-medium">Behavior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Disabled
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Guardrail does not run
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Detect
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Log the violation but allow the request
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Warn
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Log the violation and allow the request (used by Prompt
                    Injection and Keyword Rules)
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Mask
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Redact matching content before sending it upstream (supported
                    where applicable)
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Block
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Reject the request (or, for output PII, reject after the
                    provider has already responded)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Custom regex rules
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Define your own patterns to catch internal identifiers, secrets, or
            anything specific to your organization. Each rule has its own action,
            and when rules overlap the strongest wins:{" "}
            <span className="font-medium text-foreground">block &gt; mask &gt; detect</span>.
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              Masking replaces a match with{" "}
              <code className="font-mono">[REDACTED_&lt;LABEL&gt;]</code> using the
              rule&apos;s label.
            </li>
            <li>
              Limits: up to 50 rules, patterns up to 300 characters, with the{" "}
              <code className="font-mono">g i m s u</code> flags (the sticky{" "}
              <code className="font-mono">y</code> flag isn&apos;t allowed).
            </li>
            <li>
              Patterns are checked for catastrophic-backtracking safety when you
              save&mdash;an unsafe pattern is rejected with a validation error.
            </li>
            <li>Custom regex runs on request input and is evaluated entirely on Axion.</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Content moderation
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Content Moderation uses OpenAI&apos;s moderation model to flag unsafe
            input across categories such as hate, violence, sexual content,
            harassment, and self-harm. You set a threshold between 0 and 1;
            content is flagged when a category score meets or exceeds it.
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              It runs on request input and can be set to{" "}
              <code className="font-mono">detect</code> or{" "}
              <code className="font-mono">block</code>.
            </li>
            <li>
              It uses a platform-level moderation key, so it isn&apos;t billed to
              your organization and doesn&apos;t consume your provider quota.
            </li>
            <li>
              Violation reasons record only the category and score (for example{" "}
              <code className="font-mono">hate(0.91)</code>)&mdash;never the
              matched text.
            </li>
            <li>
              The dashboard label &quot;Extremism&quot; is not a native OpenAI
              category. Axion approximates it with{" "}
              <code className="font-mono">hate/threatening</code> and{" "}
              <code className="font-mono">illicit/violent</code>.
            </li>
          </ul>
          <Callout tone="info" title="Privacy note">
            Content moderation sends request content to OpenAI&apos;s moderation
            endpoint for scoring. If the moderation service is unavailable, the
            guardrail fails open and the request proceeds.
          </Callout>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Request lifecycle
          </h3>
          <CodeBlock language="text" code={GUARDRAILS_LIFECYCLE} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Safety-phase blocks (PII, injection, keywords, moderation, max
            tokens, custom regex) reject the request before any provider is
            called. The output phase runs after the response and checks{" "}
            <span className="font-medium text-foreground">PII only</span> in
            V1. On streaming responses, output PII is detect-only—bytes already
            sent cannot be retracted.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Policy Simulator
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use the built-in Policy Simulator to test prompts against your current
            Guardrail configuration.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The simulator:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Evaluates every enabled Guardrail</li>
            <li>Shows which policies matched</li>
            <li>Displays the final decision</li>
            <li>
              Calls OpenAI Moderation when Content Moderation is enabled (same
              as production; uses the platform key, not your org key)
            </li>
            <li>Never creates Request Logs</li>
            <li>Never records violations</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This lets you validate policies before enforcing them in production.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Violations</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every Detect, Warn, Mask, or Block action creates a Guardrail
            violation.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Violations include:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Triggered policy</li>
            <li>Action taken</li>
            <li>Timestamp</li>
            <li>Request metadata</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Sensitive values are always redacted before being stored.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Blocked requests
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When a <span className="font-medium text-foreground">safety-phase</span>{" "}
            guardrail blocks a request, the AI provider is never called:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>No provider cost is incurred</li>
            <li>No Request Log is created</li>
            <li>
              The request appears only in Guardrails → Recent Violations
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            An <span className="font-medium text-foreground">output-phase</span>{" "}
            PII block is different: the provider has already been called, so
            the request may still have a cost and a Request Log (recorded as
            successful with cost). The client receives a block error instead of
            the completion.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Error responses
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Blocked requests return standard OpenAI-compatible error responses.
          </p>
          <p className="text-sm font-medium text-foreground">Policy block</p>
          <CodeBlock language="json" code={GUARDRAILS_ERROR_POLICY_BLOCK} />
          <p className="text-sm font-medium text-foreground">Usage limit</p>
          <CodeBlock language="json" code={GUARDRAILS_ERROR_USAGE_LIMIT} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Streaming responses
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Request-side Guardrails behave the same for streaming and
            non-streaming requests.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            For streamed responses:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Output PII detection operates in Detect mode only.</li>
            <li>
              Streaming responses cannot be masked or blocked after data has
              already been sent.
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>PII Detection</li>
            <li>Prompt Injection Protection</li>
            <li>Content Moderation</li>
            <li>Custom Regex Rules</li>
            <li>
              <Link
                href="/dashboard/guardrails"
                className="font-medium underline underline-offset-2"
              >
                Policy Simulator
              </Link>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="hallucination"
        title="Hallucination Detection"
        description="Automatically evaluate AI responses for factual reliability using an LLM-as-a-Judge. Evaluations run asynchronously after a response is returned, so they never add latency or modify the response sent to your application."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Hallucination Detection is disabled by default.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When enabled:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Responses are evaluated asynchronously</li>
            <li>Only a configurable sample of successful responses is checked</li>
            <li>Evaluations never delay or modify responses</li>
            <li>Your provider API keys and quota are never used</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Enable Hallucination Detection
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            An organization administrator can enable Hallucination Detection from
            the dashboard.
          </p>
          <CodeBlock language="text" code={HALLUCINATION_NAV} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No changes to your application code are required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Make requests as usual
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Continue sending requests normally.
          </p>
          <CodeBlock language="typescript" code={HALLUCINATION_REQUEST} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If the request is selected by the configured sampling rate, Axion
            evaluates the response automatically after it has been returned.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Evaluation results
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each evaluation includes:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Result</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Confidence Score
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    A score from 0–100 indicating how factually grounded the
                    response appears.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Risk Level
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Low, Medium, or High risk of hallucination.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Explanation
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    A short explanation describing why the response received its
                    score.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Higher confidence scores indicate responses that appear more factually
            reliable.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Sampling</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Hallucination Detection evaluates only a configurable percentage of
            successful responses.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Choose any sampling rate between 1% and 100%.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Common presets include:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>1%</li>
            <li>5%</li>
            <li>10%</li>
            <li>25%</li>
            <li>50%</li>
            <li>100%</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Lower sampling rates reduce evaluation costs while still providing
            representative quality insights.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Dashboard</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The Hallucination Detection dashboard provides:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Total evaluations</li>
            <li>Average confidence score</li>
            <li>Risk distribution</li>
            <li>Recent evaluations</li>
            <li>Detailed explanations</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Selecting an evaluation displays the full verdict and, when available,
            the associated request and response.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Request &amp; Response payloads
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If Request &amp; Response Payload Logging is enabled, evaluation
            details also include:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Original prompt</li>
            <li>AI response</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Otherwise, only the evaluation results are stored.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How it works
          </h3>
          <CodeBlock language="text" code={HALLUCINATION_FLOW} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The evaluation always happens after the client receives the response,
            so it never affects request latency.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Platform-managed evaluations
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Hallucination Detection runs using Axion&apos;s own evaluation model.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This means:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Your provider API keys are never used.</li>
            <li>Your provider quota is never consumed.</li>
            <li>
              Evaluation costs are not included in your request&apos;s{" "}
              <code className="font-mono">cost_usd</code>.
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Limitations</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Only successful responses are evaluated.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The following requests are not evaluated:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Failed requests</li>
            <li>Blocked requests</li>
            <li>Disconnected requests</li>
            <li>Requests not selected by the sampling rate</li>
            <li>
              Responses API requests (Chat Completions only in V1)
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#payload-logging"
                className="font-medium underline underline-offset-2"
              >
                Request &amp; Response Payload Logging
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
            <li>
              <a
                href="#response-score"
                className="font-medium underline underline-offset-2"
              >
                Response Score
              </a>
            </li>
            <li>
              <a
                href="#quality-score"
                className="font-medium underline underline-offset-2"
              >
                AI Quality Score
              </a>
            </li>
            <li>
              <a
                href="#guardrails"
                className="font-medium underline underline-offset-2"
              >
                Guardrails
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="cost-governance"
        title="Cost Governance"
        description="Control your AI spending with organization-wide monthly budgets. Monitor usage, receive email alerts, and automatically block or reroute requests when your budget is exceeded. No application changes are required."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Cost Governance is disabled by default.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Once enabled, Axion automatically tracks your organization&apos;s AI
            spend for the current calendar month and enforces the budget policy
            you configure.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No application changes are required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Configure a monthly budget
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            An organization administrator can configure Cost Governance from the
            dashboard.
          </p>
          <CodeBlock language="text" code={COST_GOVERNANCE_NAV} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Continue sending requests
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application continues using the gateway normally.
          </p>
          <CodeBlock language="typescript" code={COST_GOVERNANCE_REQUEST} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion automatically tracks spend and applies your configured budget
            policy.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Enforcement policies
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Choose how Axion responds after your monthly budget has been
            exceeded.
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Policy</th>
                  <th className="px-4 py-2 font-medium">Behavior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Notify Only
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Continue processing requests while sending budget alerts.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Hard Stop
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Reject new requests before they reach the AI provider.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Fallback Model
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Automatically route requests to a lower-cost model.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Budget lifecycle
          </h3>
          <CodeBlock language="text" code={COST_GOVERNANCE_LIFECYCLE} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The budget check occurs before the provider is called.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Email alerts
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion can notify organization administrators as spending approaches
            the monthly budget.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Common alert thresholds include:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>80%</li>
            <li>90%</li>
            <li>100%</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each threshold is triggered only once per billing period to avoid
            duplicate notifications.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Budget enforcement continues even if email delivery fails.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Dashboard</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The Cost Governance dashboard provides:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Current monthly spend</li>
            <li>Remaining budget</li>
            <li>Budget utilization</li>
            <li>Active enforcement policy</li>
            <li>Recent alerts and actions</li>
            <li>Billing history</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            A budget summary is also displayed on the main dashboard.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Budget status
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your organization is automatically classified as:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Meaning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Healthy
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Less than 80% of the monthly budget has been used.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Near Budget
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Budget usage has reached the configured warning threshold.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Budget Exceeded
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Monthly budget has been exceeded and the selected policy is
                    active.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Hard Stop</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When Hard Stop is enabled, requests are rejected before reaching the
            AI provider once your recorded monthly spend has already reached the
            limit.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Enforcement uses spend from prior requests. The one request that tips
            you over the budget is still allowed; later requests are blocked.
            That means spend can go slightly above the limit.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Example:</p>
          <CodeBlock language="json" code={COST_GOVERNANCE_ERROR_HARD_STOP} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Because blocked requests never call the provider, they incur no
            additional AI cost.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Fallback Model
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Instead of rejecting requests, Axion can automatically switch to a
            lower-cost model after the monthly budget has been exceeded.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When fallback applies, Axion pins that provider and model and skips{" "}
            <a
              href="#auto-routing"
              className="font-medium underline underline-offset-2"
            >
              Intelligent Routing
            </a>
            —even if the request used{" "}
            <code className="font-mono">model: &quot;auto&quot;</code>.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If the configured fallback model cannot be used, Axion continues with
            the original request instead of failing it.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This ensures budget controls never reduce application availability.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Request Logs
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When Cost Governance is enabled, Request Logs include additional
            budget information, including:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Budget limit</li>
            <li>Budget usage</li>
            <li>Active policy</li>
            <li>Budget action</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This makes budget decisions fully auditable.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Billing period
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Budgets are tracked per organization and reset automatically at the
            start of each calendar month (UTC).
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Historical spending remains available through Billing History.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#cost-calculation"
                className="font-medium underline underline-offset-2"
              >
                Cost Calculation
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
            <li>
              <a
                href="#fallback"
                className="font-medium underline underline-offset-2"
              >
                Fallback
              </a>
            </li>
            <li>AI Cost Insights</li>
            <li>
              <Link
                href="/dashboard/cost-governance"
                className="font-medium underline underline-offset-2"
              >
                Billing History
              </Link>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="cost-forecast"
        title="Cost Forecast"
        description="Project your organization's month-end AI spend, compare it against your monthly budget, and receive proactive alerts before projected spending exceeds configured thresholds."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Spend Forecast
          </h3>
          <CodeBlock language="text" code={COST_FORECAST_NAV} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The forecast refreshes once per day.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What you&apos;ll see
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each forecast includes:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Metric</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Projected Spend
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Estimated month-end AI spend
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Budget Usage
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Projected percentage of your monthly budget
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Remaining Budget / Overage
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Expected remaining budget or projected overspend
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Confidence
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Reliability of the forecast
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Provider Breakdown
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Projected spend by provider
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Model Breakdown
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Projected spend by model
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Forecast confidence
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Every forecast includes a confidence level based on available usage
            history.
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Confidence</th>
                  <th className="px-4 py-2 font-medium">Meaning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    High
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    At least 14 days of history with a clear trend (r² ≥ 0.5).
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Medium
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    At least 7 days of history with a usable projection.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Low
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Limited history. Forecast uses a simple run-rate estimate.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Confidence helps you understand how much trust to place in the
            prediction.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How forecasts are calculated
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion automatically chooses the most reliable forecasting method.
          </p>
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Run Rate</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Projects your month-end spend using your current average daily
                spend.
              </p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Best for:
              </p>
              <ul className="ml-5 mt-1 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                <li>New organizations</li>
                <li>Early in the month</li>
                <li>Limited usage history</li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                Trend Analysis
              </p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Uses recent daily spending patterns to project future usage.
              </p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Best for:
              </p>
              <ul className="ml-5 mt-1 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                <li>Established workloads</li>
                <li>Growing or declining usage</li>
                <li>Organizations with sufficient historical data</li>
              </ul>
            </div>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion automatically selects the most appropriate method for each
            forecast.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Proactive budget alerts
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When a monthly budget is configured, Cost Forecast can notify
            organization administrators before projected spending exceeds
            configured thresholds.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Common forecast alert thresholds include:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>80%</li>
            <li>90%</li>
            <li>100%</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Forecast alerts are independent of the real-time budget alerts
            provided by Cost Governance.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Dashboard</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The Spend Forecast dashboard helps you answer questions such as:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Are we on track to exceed our budget?</li>
            <li>Which provider will generate the highest cost?</li>
            <li>Which models contribute most to projected spend?</li>
            <li>How much budget is likely to remain at month end?</li>
            <li>
              When is projected spend expected to cross each alert threshold
              (for example, 80% or 90%)?
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Availability
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Cost Forecast requires historical usage data.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If insufficient usage exists, the dashboard displays an empty state
            until enough data has been collected to generate a reliable forecast.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Forecasts are updated once per day and should be used for planning
            rather than real-time spend monitoring.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            For current spending, refer to{" "}
            <a
              href="#cost-governance"
              className="font-medium underline underline-offset-2"
            >
              Cost Governance
            </a>
            .
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#cost-governance"
                className="font-medium underline underline-offset-2"
              >
                Cost Governance
              </a>
            </li>
            <li>AI Cost Insights</li>
            <li>
              <a
                href="#cost-calculation"
                className="font-medium underline underline-offset-2"
              >
                Cost Calculation
              </a>
            </li>
            <li>
              <Link
                href="/dashboard/cost-governance"
                className="font-medium underline underline-offset-2"
              >
                Billing History
              </Link>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="cost-anomaly"
        title="Cost Anomaly Detection"
        description="Detect unexpected spikes in AI spending before they become expensive incidents. Cost Anomaly Detection automatically identifies abnormal daily spend and alerts your team about potential runaway loops, leaked API keys, or faulty deployments."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Cost Anomaly Detection is disabled by default.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When enabled, Axion analyzes your daily AI spending once per day and
            automatically detects unusual increases compared to your historical
            usage.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No application changes are required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Enable Cost Anomaly Detection
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            An organization administrator can configure anomaly detection from the
            dashboard.
          </p>
          <CodeBlock language="text" code={COST_ANOMALY_NAV} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How anomaly detection works
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Once per day, Axion compares yesterday&apos;s total AI spend with your
            normal daily spending.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If spending exceeds your configured threshold, an anomaly is recorded
            and administrators are notified.
          </p>
          <CodeBlock language="text" code={COST_ANOMALY_FLOW} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Detection settings
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Setting</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Alert Threshold
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    The multiplier above your normal daily spend required to
                    trigger an alert (default: 3×).
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Minimum Daily Spend
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Ignore unusually small spending changes below a configured
                    amount (default: $1).
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            These settings help reduce false positives while still detecting
            meaningful spending spikes.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Built-in noise reduction
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            To improve accuracy, Axion automatically:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Uses the previous complete day for analysis.</li>
            <li>
              Requires at least 7 days of historical usage before detecting
              anomalies.
            </li>
            <li>Ignores very small spending amounts.</li>
            <li>Generates at most one alert per day.</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This prevents alerts caused by normal day-to-day fluctuations.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Dashboard</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Detected anomalies appear in:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Cost Governance → Anomaly Detection</li>
            <li>Dashboard alerts</li>
            <li>Recent Alerts &amp; Actions</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each anomaly includes:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Date</li>
            <li>Daily spend</li>
            <li>Typical daily spend</li>
            <li>Increase multiplier (for example, 23× normal)</li>
            <li>Top providers and models that drove the day&apos;s spend</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Notifications
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When an anomaly is detected, Axion notifies organization
            administrators by email.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each spending spike generates only one notification, even if anomaly
            detection runs multiple times for the same day.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Budget independence
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Cost Anomaly Detection works independently of Cost Governance.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            You can use it:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>With a monthly budget</li>
            <li>Without a monthly budget</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This makes it useful for teams that want visibility into unusual
            spending without enforcing spending limits.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            When to use each feature
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Feature</th>
                  <th className="px-4 py-2 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Cost Governance
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Control monthly spending with budgets and enforcement policies.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Cost Forecast
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Predict month-end spending based on current usage trends.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Cost Anomaly Detection
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Detect unexpected daily spending spikes.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Together, these features provide both proactive planning and rapid
            detection of unusual spending.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#cost-governance"
                className="font-medium underline underline-offset-2"
              >
                Cost Governance
              </a>
            </li>
            <li>
              <a
                href="#cost-forecast"
                className="font-medium underline underline-offset-2"
              >
                Cost Forecast
              </a>
            </li>
            <li>AI Cost Insights</li>
            <li>
              <Link
                href="/dashboard/cost-governance"
                className="font-medium underline underline-offset-2"
              >
                Billing History
              </Link>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="what-if"
        title="What-If Calculator"
        description="Estimate how much you could save by switching a feature to a different AI model. Using your historical request data, Axion simulates what the same traffic would have cost on another model—without changing your live application."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The What-If Calculator is a read-only simulation.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">It:</p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Uses historical request data</li>
            <li>Never changes routing</li>
            <li>Never affects live traffic</li>
            <li>Never adds latency</li>
            <li>Requires no application changes</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Tag your requests
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            To group traffic by feature, include a{" "}
            <code className="font-mono">metadata.feature</code> tag in your
            requests.
          </p>
          <CodeBlock language="typescript" code={WHAT_IF_TAG_REQUEST} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Requests without a feature tag can&apos;t be grouped for simulation.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Run a simulation
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Open the What-If Calculator in the dashboard.
          </p>
          <CodeBlock language="text" code={WHAT_IF_NAV} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Select:</p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              Time range:{" "}
              <code className="font-mono">7d</code>,{" "}
              <code className="font-mono">30d</code>,{" "}
              <code className="font-mono">90d</code>, or{" "}
              <code className="font-mono">this_month</code> (month-to-date, UTC)
            </li>
            <li>Feature</li>
            <li>Current model</li>
            <li>Target model</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion automatically calculates the projected cost.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Simulation results
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each simulation shows:
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Metric</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Actual Cost
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    What you actually paid.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Projected Cost
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    What the same requests would have cost on another model.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Estimated Savings
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Difference between actual and projected cost.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Savings (%)
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Percentage reduction in spending.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If the target model is more expensive, Axion reports the additional
            projected cost instead of savings.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How it works
          </h3>
          <CodeBlock language="text" code={WHAT_IF_FLOW} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The simulation never sends requests to an AI provider.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Accuracy</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The What-If Calculator provides a realistic estimate based on your
            historical usage.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The calculation reuses the recorded token counts from your original
            requests and applies the selected model&apos;s pricing.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Actual costs may differ because models vary in:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Tokenization</li>
            <li>Response length</li>
            <li>Prompt caching</li>
            <li>Reasoning token usage</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When the source traffic used reasoning models (o-series or GPT-5),
            the simulation slightly overstates the target model&apos;s cost.
            Real savings are at least as good as the estimate shows.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Treat the results as a planning tool rather than an exact invoice.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Requirements
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The What-If Calculator requires:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Historical Request Logs</li>
            <li>Feature-tagged requests (metadata.feature)</li>
            <li>Pricing information for the selected target model</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Only successful requests are included in simulations.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Read-only</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The What-If Calculator never:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Changes routing</li>
            <li>Modifies Feature Routing Policies</li>
            <li>Sends requests to AI providers</li>
            <li>Affects production traffic</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            It only analyzes historical request data.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#metadata"
                className="font-medium underline underline-offset-2"
              >
                Metadata
              </a>
            </li>
            <li>
              <a
                href="#cost-governance"
                className="font-medium underline underline-offset-2"
              >
                Cost Governance
              </a>
            </li>
            <li>
              <a
                href="#cost-forecast"
                className="font-medium underline underline-offset-2"
              >
                Cost Forecast
              </a>
            </li>
            <li>
              <a
                href="#cost-calculation"
                className="font-medium underline underline-offset-2"
              >
                Cost Calculation
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="vision"
        title="Vision"
        description="Analyze images using vision-capable AI models through the OpenAI SDK. Axion supports both remote image URLs and Base64-encoded images without changing your application code."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Supported image formats
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Vision requests support:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Remote image URLs</li>
            <li>Base64-encoded data URLs</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use any vision-capable model, such as GPT-4o or Claude Sonnet.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Encode a local image
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Convert a local image to a Base64 data URL.
          </p>
          <CodeBlock language="typescript" code={VISION_ENCODE_IMAGE} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Analyze an image
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Include an <code className="font-mono">image_url</code> content block
            alongside your prompt.
          </p>
          <CodeBlock language="typescript" code={VISION_ANALYZE_IMAGE} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application uses the same OpenAI request format regardless of
            which provider serves the request.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Supported inputs
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Input</th>
                  <th className="px-4 py-2 font-medium">Supported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Remote image URLs
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Base64 data URLs
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Request size limit
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Vision requests support request bodies up to 25 MB.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            For large images or multiple images, prefer remote URLs instead of
            embedding Base64 data to reduce request size and improve
            performance.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#openai"
                className="font-medium underline underline-offset-2"
              >
                OpenAI
              </a>
            </li>
            <li>
              <a
                href="#anthropic"
                className="font-medium underline underline-offset-2"
              >
                Anthropic
              </a>
            </li>
            <li>
              <a
                href="#streaming"
                className="font-medium underline underline-offset-2"
              >
                Streaming Responses
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="tools"
        title="Tool Calling"
        description="Enable AI models to call your application functions using the OpenAI SDK. Axion automatically translates tool definitions and tool calls across supported providers, so the same code works with both OpenAI and Anthropic."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How it works
          </h3>
          <ol className="ml-5 list-decimal space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Define your tools.</li>
            <li>Send them with your request.</li>
            <li>The model decides when to call a tool.</li>
            <li>Execute the function in your application.</li>
            <li>Send the tool result back to continue the conversation.</li>
          </ol>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Define a tool
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Create a tool using the standard OpenAI function calling format.
          </p>
          <CodeBlock language="typescript" code={TOOLS_DEFINE} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Send the request
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Pass the tools with your request.
          </p>
          <CodeBlock language="typescript" code={TOOLS_SEND_REQUEST} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Handle tool calls
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When the model requests a tool, execute it in your application and
            continue the conversation.
          </p>
          <CodeBlock language="typescript" code={TOOLS_HANDLE_CALLS} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Provider compatibility
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion automatically handles provider differences.
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Provider</th>
                  <th className="px-4 py-2 font-medium">Behavior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    OpenAI
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Tools are forwarded unchanged.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Anthropic
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    OpenAI tool definitions are translated to the Anthropic
                    Messages API and tool results are translated back into the
                    OpenAI format. Multimodal tool results (for example, text
                    plus an image) are also translated.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application always works with the OpenAI SDK.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Request flow
          </h3>
          <CodeBlock language="text" code={TOOLS_FLOW} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Best practices
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Keep tool names descriptive and stable.</li>
            <li>Use JSON Schema to validate tool arguments.</li>
            <li>Execute tool calls in your application—not inside Axion.</li>
            <li>Return structured data whenever possible.</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#openai"
                className="font-medium underline underline-offset-2"
              >
                OpenAI
              </a>
            </li>
            <li>
              <a
                href="#anthropic"
                className="font-medium underline underline-offset-2"
              >
                Anthropic
              </a>
            </li>
            <li>MCP</li>
            <li>
              <a
                href="#streaming"
                className="font-medium underline underline-offset-2"
              >
                Streaming Responses
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="structured"
        title="Structured Outputs & JSON Mode"
        description="Generate reliable, structured responses using JSON mode, JSON Schema, or the OpenAI SDK's parse() helpers. Axion forwards structured output requests unchanged and automatically translates them for supported providers, so your application code stays the same."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Supported formats
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion supports all standard OpenAI structured output features,
            including:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>JSON Mode (response_format)</li>
            <li>JSON Schema</li>
            <li>
              <code className="font-mono">chat.completions.parse()</code>
            </li>
            <li>
              <code className="font-mono">zodResponseFormat()</code>
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application continues using the official OpenAI SDK.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Define a schema
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Create a Zod schema describing the response you expect.
          </p>
          <CodeBlock language="typescript" code={STRUCTURED_DEFINE_SCHEMA} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Generate structured output
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use the OpenAI SDK&apos;s <code className="font-mono">parse()</code>{" "}
            helper exactly as you would with OpenAI.
          </p>
          <CodeBlock language="typescript" code={STRUCTURED_GENERATE} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The returned object is fully typed from your Zod schema.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Supported features
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Feature</th>
                  <th className="px-4 py-2 font-medium">Supported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    JSON Mode (response_format)
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    JSON Schema
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    chat.completions.parse()
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    zodResponseFormat()
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Typed message.parsed
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Provider compatibility
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion automatically handles provider differences.
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Provider</th>
                  <th className="px-4 py-2 font-medium">Behavior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    OpenAI
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Structured output requests are forwarded unchanged.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Anthropic
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Structured output requests are translated automatically while
                    preserving the OpenAI SDK experience.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application continues using the OpenAI SDK regardless of which
            provider serves the request.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Request flow
          </h3>
          <CodeBlock language="text" code={STRUCTURED_FLOW} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Best practices
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Prefer Zod schemas for end-to-end type safety.</li>
            <li>
              Use JSON Schema when sharing schemas across languages or services.
            </li>
            <li>
              Keep schemas focused and validate only the fields your application
              needs.
            </li>
            <li>
              Use <code className="font-mono">parse()</code> whenever possible
              to avoid manual JSON parsing.
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#openai"
                className="font-medium underline underline-offset-2"
              >
                OpenAI
              </a>
            </li>
            <li>
              <a
                href="#anthropic"
                className="font-medium underline underline-offset-2"
              >
                Anthropic
              </a>
            </li>
            <li>
              <a
                href="#tools"
                className="font-medium underline underline-offset-2"
              >
                Tool Calling
              </a>
            </li>
            <li>
              <a
                href="#vision"
                className="font-medium underline underline-offset-2"
              >
                Vision
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="responses"
        title="Responses API"
        description="Use OpenAI's Responses API through Axion with the same OpenAI SDK and request format. Axion proxies the Responses API unchanged, adding request logging, cost tracking, retries, guardrails, and observability without modifying your application code."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The Responses API is OpenAI-only.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion forwards requests and responses without translation, preserving
            the native OpenAI Responses API experience.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use the same gateway URL and API key as Chat Completions.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Create a response
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Store an OpenAI provider key, then call{" "}
            <code className="font-mono">responses.create()</code>.
          </p>
          <CodeBlock language="typescript" code={RESPONSES_CREATE} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Streaming</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Enable streaming with <code className="font-mono">stream: true</code>
            .
          </p>
          <CodeBlock language="typescript" code={RESPONSES_STREAM_TS} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Streaming behaves exactly as it does when calling OpenAI directly.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The cost/usage <code className="font-mono">gateway_metadata</code>{" "}
            event for the Responses API reports usage with{" "}
            <code className="font-mono">input_tokens</code> and{" "}
            <code className="font-mono">output_tokens</code> (matching the
            Responses API shape), rather than the{" "}
            <code className="font-mono">prompt_tokens</code> /{" "}
            <code className="font-mono">completion_tokens</code> fields used by
            Chat Completions.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Supported operations
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion supports the complete Responses API lifecycle.
          </p>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Operation</th>
                  <th className="px-4 py-2 font-medium">Supported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Create Response
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Streaming
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Retrieve Response
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Cancel Response
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Delete Response
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Background Responses
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What Axion adds
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            While the request and response format remain unchanged, Axion
            automatically provides:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Request logging</li>
            <li>Cost calculation</li>
            <li>Token usage tracking</li>
            <li>Guardrails</li>
            <li>Automatic retries</li>
            <li>Configurable timeouts</li>
            <li>Request IDs</li>
            <li>Rate-limit visibility</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No additional SDK changes are required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Background responses
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Background responses can be retrieved using the standard Responses
            API endpoints.
          </p>
          <CodeBlock language="text" code={RESPONSES_BACKGROUND_ENDPOINTS} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Background management operations do not consume additional model
            tokens.
          </p>
          <Callout tone="warning" title="Cost for background responses">
            A background response returns immediately with a{" "}
            <code className="font-mono">queued</code> status and no token usage,
            so its cost is <strong>not captured</strong> at create time. The
            retrieve, cancel, and delete operations are observability-only and
            are logged with zero tokens and a null cost. Synchronous (non-background)
            responses are priced at create time like Chat Completions. If you
            need per-request cost for long-running work, prefer synchronous or
            streaming responses.
          </Callout>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Provider support
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Provider</th>
                  <th className="px-4 py-2 font-medium">Supported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    OpenAI
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Anthropic
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ❌
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The Responses API currently supports OpenAI models only.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Requests using non-OpenAI models return an{" "}
            <code className="font-mono">unsupported_provider</code> error before
            any provider request is made.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Operational behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Responses API requests inherit the same platform capabilities as Chat
            Completions, including:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Request Logs</li>
            <li>Cost Calculation</li>
            <li>Guardrails</li>
            <li>Retry</li>
            <li>Timeout</li>
            <li>Request IDs</li>
            <li>Rate-limit headers</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Provider fallback is not supported because the Responses API currently
            has a single upstream provider.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Hallucination Detection and Response Score apply to Chat Completions
            only in V1—Responses API traffic is not scored or judged.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Metadata</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The Responses API supports metadata natively.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Metadata is:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Forwarded to OpenAI</li>
            <li>Stored in Request Logs</li>
            <li>Available for analytics and filtering</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The same metadata limits apply as Chat Completions.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#first-chat"
                className="font-medium underline underline-offset-2"
              >
                Chat Completions
              </a>
            </li>
            <li>
              <a
                href="#streaming"
                className="font-medium underline underline-offset-2"
              >
                Streaming Responses
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
            <li>
              <a
                href="#cost-calculation"
                className="font-medium underline underline-offset-2"
              >
                Cost Calculation
              </a>
            </li>
            <li>
              <a
                href="#guardrails"
                className="font-medium underline underline-offset-2"
              >
                Guardrails
              </a>
            </li>
            <li>
              <a
                href="#metadata"
                className="font-medium underline underline-offset-2"
              >
                Metadata
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="models"
        title="List Models"
        description="Retrieve the list of models available to your organization's OpenAI provider key. Axion proxies the OpenAI Models API unchanged, making it easy to verify your provider key and discover available models."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Default behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The Models API is OpenAI-only.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion forwards your stored OpenAI provider key to OpenAI and returns
            the response unchanged.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No application changes are required.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            List available models
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Store an OpenAI provider key, then call{" "}
            <code className="font-mono">models.list()</code>.
          </p>
          <CodeBlock language="typescript" code={MODELS_LIST} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            A successful response confirms that your OpenAI provider key is
            valid and returns the models available to that account.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Supported operations
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Operation</th>
                  <th className="px-4 py-2 font-medium">Supported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    List Models (GET /v1/models)
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Retrieve Model (GET /v1/models/&#123;id&#125;)
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ❌
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Only model listing is currently supported.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Listing models does not create a Request Log or incur cost tracking.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Provider support
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Provider</th>
                  <th className="px-4 py-2 font-medium">Supported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    OpenAI
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Anthropic
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ❌
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The endpoint always uses your organization&apos;s stored OpenAI
            provider key.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Operational behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Unlike inference requests, model listing:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Does not invoke an AI model</li>
            <li>Does not consume tokens</li>
            <li>Does not generate AI costs</li>
            <li>Does not create a Request Log</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This endpoint is intended for provider discovery and key validation.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Key validation
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            <code className="font-mono">models.list()</code> is the simplest way
            to verify that your stored OpenAI provider key is working correctly.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If the key is invalid, revoked, or lacks access, Axion forwards the
            original OpenAI error unchanged.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Response behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion returns the OpenAI Models API response without modification.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This means your application receives the same response format as
            calling OpenAI directly.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#openai"
                className="font-medium underline underline-offset-2"
              >
                OpenAI
              </a>
            </li>
            <li>
              <Link
                href="/dashboard/provider-keys"
                className="font-medium underline underline-offset-2"
              >
                Provider Keys
              </Link>
            </li>
            <li>
              <a
                href="#request-id"
                className="font-medium underline underline-offset-2"
              >
                Request IDs
              </a>
            </li>
            <li>
              <a
                href="#metadata"
                className="font-medium underline underline-offset-2"
              >
                Metadata
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="endpoints"
        title="Endpoints"
        description="Axion exposes OpenAI-compatible endpoints through a single gateway. Use the official OpenAI SDK by pointing it to your Axion base URL—no SDK changes required."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Base URL</h3>
          <CodeBlock language="text" code={ENDPOINTS_BASE_URL} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Authenticate every request using your Gateway API key.
          </p>
          <CodeBlock language="text" code={ENDPOINTS_AUTH_HEADER} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Supported endpoints
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Method</th>
                  <th className="px-4 py-2 font-medium">Endpoint</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    POST
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    /chat/completions
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    OpenAI &amp; Anthropic
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    POST
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    /responses
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    OpenAI only
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    GET
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    /responses/&#123;id&#125;
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Retrieve or poll background responses
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    POST
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    /responses/&#123;id&#125;/cancel
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Cancel a background response
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    DELETE
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    /responses/&#123;id&#125;
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Delete a stored response
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    GET
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    /models
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    OpenAI only
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    GET
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    /health
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Health check
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    GET
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    /me
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Current authentication context
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    POST
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    /embeddings
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    🚧 Coming Soon
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400" />
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    POST
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    /images/*
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    🚧 Coming Soon
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400" />
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    POST
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    /audio/*
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    🚧 Coming Soon
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400" />
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Provider support
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Endpoint</th>
                  <th className="px-4 py-2 font-medium">OpenAI</th>
                  <th className="px-4 py-2 font-medium">Anthropic</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Chat Completions
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Responses API
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ❌
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Models API
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ✅
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    ❌
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Authentication
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use a Gateway API key for all production requests.
          </p>
          <CodeBlock language="text" code={ENDPOINTS_AUTH_HEADER} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Dashboard sessions are supported only for internal dashboard
            functionality and should not be used by external applications.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Timeout behavior
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            AI inference endpoints use Axion&apos;s configurable timeout system.
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Chat Completions</li>
            <li>Responses API</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Control-plane endpoints (<code className="font-mono">/health</code>{" "}
            and <code className="font-mono">/me</code>) use a fixed 15-second
            server-side timeout.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Unsupported endpoints
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Endpoints that are not yet implemented return:
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            <code className="font-mono">HTTP 501 Not Implemented</code>
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This allows your application to distinguish unsupported features
            from provider errors.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#first-chat"
                className="font-medium underline underline-offset-2"
              >
                Chat Completions
              </a>
            </li>
            <li>
              <a
                href="#responses"
                className="font-medium underline underline-offset-2"
              >
                Responses API
              </a>
            </li>
            <li>
              <a
                href="#models"
                className="font-medium underline underline-offset-2"
              >
                Models API
              </a>
            </li>
            <li>Authentication</li>
            <li>
              <a
                href="#timeout"
                className="font-medium underline underline-offset-2"
              >
                Timeout
              </a>
            </li>
            <li>
              <a
                href="#openai"
                className="font-medium underline underline-offset-2"
              >
                OpenAI
              </a>
            </li>
            <li>
              <a
                href="#anthropic"
                className="font-medium underline underline-offset-2"
              >
                Anthropic
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="errors"
        title="Errors"
        description="Axion is fully OpenAI-compatible. When an AI provider returns an error, Axion forwards the original status code and response body unchanged. Errors generated by Axion itself use the gateway-specific error codes documented below."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Handle errors
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use the OpenAI SDK as usual.
          </p>
          <CodeBlock language="typescript" code={ERRORS_HANDLE} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When contacting support, include the{" "}
            <code className="font-mono">x-gateway-request-id</code> response
            header.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Gateway errors
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Code</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                  <th className="px-4 py-2 font-medium">Resolution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    400
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    missing_provider_key
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    No provider key is configured.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Add the required provider key.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    400
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    unknown_model
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Model name is not recognized.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Use a supported model name.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    400
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    unsupported_provider
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Provider doesn&apos;t support the requested endpoint.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Use a supported provider.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    400
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    invalid_request_error
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Invalid request or provider translation failed.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Correct the request payload.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    400
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    guardrail_limit_exceeded
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Maximum input token limit exceeded.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Reduce the prompt or increase the configured limit.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    401
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Authentication failed
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Gateway API key is invalid or revoked.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Generate a new Gateway API key.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    403
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    guardrail_blocked
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    A Guardrail blocked the request.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Review your Guardrail policy.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    403
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    budget_exceeded
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Monthly AI budget exceeded.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Increase the budget or change the enforcement policy.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    499
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    gateway_error
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Client disconnected before completion.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Retry if appropriate.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    501
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    unsupported_endpoint
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Endpoint isn&apos;t implemented.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Use a supported endpoint.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    502
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    gateway_error
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Upstream provider couldn&apos;t be reached.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Retry the request.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    503
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Control Plane Timeout
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Internal control-plane request timed out.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Retry the request.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    504
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    gateway_error
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Request exceeded the configured timeout.
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Increase the timeout or simplify the request.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Upstream provider errors
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Provider errors are forwarded without modification.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This includes:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>HTTP status code</li>
            <li>Error code</li>
            <li>Error message</li>
            <li>Response body</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application receives the same error format as calling the
            provider directly.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Streaming errors
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If a streaming request fails after the response has started, Axion
            sends a terminal error event followed by the stream completion
            marker.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The OpenAI SDK surfaces this as an exception from the async iterator.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Common troubleshooting
          </h3>

          <h4 className="text-sm font-medium text-foreground">
            Authentication failed
          </h4>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Verify:</p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Gateway API key</li>
            <li>Authorization header</li>
            <li>API key hasn&apos;t been revoked</li>
          </ul>

          <h4 className="text-sm font-medium text-foreground">
            Missing provider key
          </h4>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your organization hasn&apos;t connected the required AI provider.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Open:</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            <Link
              href="/dashboard/provider-keys"
              className="font-medium underline underline-offset-2"
            >
              Dashboard → Provider Keys
            </Link>
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            and add the appropriate provider key.
          </p>

          <h4 className="text-sm font-medium text-foreground">
            Unknown model
          </h4>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Verify that:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>The model name is correct.</li>
            <li>The provider supports that model.</li>
            <li>The correct provider prefix is used if required.</li>
          </ul>

          <h4 className="text-sm font-medium text-foreground">
            Request blocked
          </h4>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The request was rejected by:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Guardrails</li>
            <li>Cost Governance</li>
            <li>Organization policy</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Review the corresponding dashboard page for more details.
          </p>

          <h4 className="text-sm font-medium text-foreground">
            Request timed out
          </h4>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Long-running requests may exceed the configured timeout.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Possible solutions:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              Increase <code className="font-mono">timeout.totalMs</code>
            </li>
            <li>Split large tasks into smaller requests</li>
            <li>Retry the request</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#guardrails"
                className="font-medium underline underline-offset-2"
              >
                Guardrails
              </a>
            </li>
            <li>
              <a
                href="#cost-governance"
                className="font-medium underline underline-offset-2"
              >
                Cost Governance
              </a>
            </li>
            <li>
              <a
                href="#timeout"
                className="font-medium underline underline-offset-2"
              >
                Timeout
              </a>
            </li>
            <li>
              <a
                href="#retry"
                className="font-medium underline underline-offset-2"
              >
                Retry
              </a>
            </li>
            <li>
              <a
                href="#fallback"
                className="font-medium underline underline-offset-2"
              >
                Fallback
              </a>
            </li>
            <li>
              <a
                href="#circuit-breaker"
                className="font-medium underline underline-offset-2"
              >
                Circuit Breaker
              </a>
            </li>
            <li>
              <a
                href="#request-id"
                className="font-medium underline underline-offset-2"
              >
                Request IDs
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="best-practices"
        title="Best Practices"
        description="Follow these recommendations to build reliable, observable, and cost-efficient AI applications with Axion."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Keep Gateway API keys server-side
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Gateway API keys provide access to your organization&apos;s connected
            AI providers.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Never expose them in browsers, mobile apps, or public repositories.
          </p>
          <CodeBlock language="text" code={BEST_PRACTICES_ENV_VARS} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Use separate environments
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Create separate Gateway API keys for each environment.
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Production</li>
            <li>Staging</li>
            <li>Development</li>
            <li>Local</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This lets you rotate or revoke one environment without affecting the
            others.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Tag every request
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Always include request metadata.
          </p>
          <CodeBlock language="typescript" code={BEST_PRACTICES_METADATA} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Metadata powers:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Request Logs</li>
            <li>Analytics</li>
            <li>Cost attribution</li>
            <li>AI Cost Insights</li>
            <li>Intelligent Routing</li>
            <li>What-If Calculator</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Enable retries and fallback
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Production applications should always enable automatic retries and
            fallback providers in the request body. Fallback is per-request—
            there is no organization-wide default fallback setting yet.
          </p>
          <CodeBlock language="typescript" code={BEST_PRACTICES_RETRY_FALLBACK} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This improves availability during provider outages and transient
            failures.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Use appropriate timeouts
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Configure your SDK timeout to be greater than or equal to the
            gateway timeout.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This is especially important for:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Long-running reasoning models</li>
            <li>Streaming responses</li>
            <li>Large prompts</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Monitor costs
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Read <code className="font-mono">cost_usd</code> from every response
            and monitor spending through:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Cost Governance</li>
            <li>Cost Forecast</li>
            <li>AI Cost Insights</li>
            <li>Cost Anomaly Detection</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This helps prevent unexpected AI spending.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Capture request IDs
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Log <code className="font-mono">x-gateway-request-id</code> for every
            failed request.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            It allows you to quickly locate requests in Axion and simplifies
            troubleshooting.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If you&apos;re working with an AI provider, also record the
            provider&apos;s request ID.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Let Axion handle reliability
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Avoid implementing duplicate retry logic in your application.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion already provides:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Automatic retries</li>
            <li>Provider fallback</li>
            <li>Circuit Breaker</li>
            <li>Configurable timeouts</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Duplicate retry systems can increase latency and accidentally
            multiply requests.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Use the right model for each feature
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Avoid using a single model everywhere.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Instead:</p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              Tag requests with <code className="font-mono">metadata.feature</code>
            </li>
            <li>Configure Feature Routing Policies</li>
            <li>
              Use <code className="font-mono">model: &quot;auto&quot;</code>
            </li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This allows Axion to automatically select the best model for each
            feature.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Turn on observability
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Enable the platform features that make production systems easier to
            operate:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Request Logs</li>
            <li>Payload Logging (when appropriate)</li>
            <li>Guardrails</li>
            <li>Cost Governance</li>
            <li>Hallucination Detection</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            These features help you debug issues, monitor quality, and control
            costs.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Keep provider integrations simple
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use the official OpenAI SDK everywhere.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Axion handles:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Multi-provider routing</li>
            <li>Provider translation</li>
            <li>Streaming</li>
            <li>Tool calling</li>
            <li>Vision</li>
            <li>Structured outputs</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application code remains consistent even when providers change.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#metadata"
                className="font-medium underline underline-offset-2"
              >
                Metadata
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
            <li>
              <a
                href="#retry"
                className="font-medium underline underline-offset-2"
              >
                Retry
              </a>
            </li>
            <li>
              <a
                href="#fallback"
                className="font-medium underline underline-offset-2"
              >
                Fallback
              </a>
            </li>
            <li>
              <a
                href="#timeout"
                className="font-medium underline underline-offset-2"
              >
                Timeout
              </a>
            </li>
            <li>
              <a
                href="#guardrails"
                className="font-medium underline underline-offset-2"
              >
                Guardrails
              </a>
            </li>
            <li>
              <a
                href="#cost-governance"
                className="font-medium underline underline-offset-2"
              >
                Cost Governance
              </a>
            </li>
            <li>
              <a
                href="#auto-routing"
                className="font-medium underline underline-offset-2"
              >
                Intelligent Routing
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="provider-keys"
        title="Provider keys (BYOK)"
        description="Axion is bring-your-own-key. Store your own OpenAI and Anthropic API keys once, encrypted at rest, and every request routes through your provider account and your provider billing."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            How it works
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            An organization administrator adds a provider key once from the
            dashboard. Axion encrypts it at rest and uses it on every upstream
            request&mdash;so usage is billed to your own OpenAI or Anthropic
            account.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your application never sends the provider key. It authenticates with
            a{" "}
            <a
              href="#api-keys"
              className="font-medium underline underline-offset-2"
            >
              Gateway API key
            </a>
            , and Axion attaches the right provider credential for you.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Add a provider key
          </h3>
          <CodeBlock language="text" code={PROVIDER_KEYS_NAV} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            You can also manage keys from the{" "}
            <Link
              href="/dashboard/provider-keys"
              className="font-medium underline underline-offset-2"
            >
              Provider Keys
            </Link>{" "}
            page.
          </p>
          <CodeBlock language="typescript" code={KEYS_CLIENT} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            One key per provider
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each organization stores a single key per provider
            (<code className="font-mono">openai</code> and{" "}
            <code className="font-mono">anthropic</code>). Adding a key for a
            provider that already has one replaces it&mdash;handy for key
            rotation.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            A request routed to a provider that has no stored key fails fast with{" "}
            <code className="font-mono">missing_provider_key</code> before any
            upstream call. During{" "}
            <a
              href="#fallback"
              className="font-medium underline underline-offset-2"
            >
              fallback
            </a>
            , a target with no key is skipped and the chain continues.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Security</h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Keys are encrypted at rest with AES-256-GCM.</li>
            <li>
              The dashboard only ever shows a non-sensitive preview (for
              example, <code className="font-mono">sk-...A8c2</code>).
            </li>
            <li>
              The decrypted key is never returned by the API and never written
              to logs.
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#api-keys"
                className="font-medium underline underline-offset-2"
              >
                Gateway API keys
              </a>
            </li>
            <li>
              <a
                href="#quickstart"
                className="font-medium underline underline-offset-2"
              >
                Quickstart
              </a>
            </li>
            <li>
              <a
                href="#openai"
                className="font-medium underline underline-offset-2"
              >
                OpenAI
              </a>
            </li>
            <li>
              <a
                href="#anthropic"
                className="font-medium underline underline-offset-2"
              >
                Anthropic
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="api-keys"
        title="Gateway API keys"
        description="Gateway API keys are the ag_live_ tokens your application uses to call Axion. They authenticate requests and scope them to your organization—without ever exposing your provider keys."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What they are
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            A Gateway API key is a bearer token in the form{" "}
            <code className="font-mono">ag_live_...</code>. Your app sends it as
            a standard <code className="font-mono">Authorization</code> header;
            Axion resolves it to your organization and applies your provider
            keys, routing, guardrails, and budgets.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Create a key
          </h3>
          <CodeBlock language="text" code={API_KEYS_NAV} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The full secret is shown{" "}
            <span className="font-medium text-foreground">only once</span> at
            creation&mdash;copy it and store it somewhere safe. Afterwards the
            dashboard shows just a prefix and the last four characters.
          </p>
          <CodeBlock language="text" code={API_KEY_FORMAT} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">Use the key</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Point the OpenAI SDK at Axion and pass the key as the API key. Keep
            it server-side&mdash;never ship it to a browser or mobile app.
          </p>
          <CodeBlock language="typescript" code={KEYS_CLIENT} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Revoke a key
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Revoking a key from the dashboard takes effect immediately&mdash;the
            next request using it is rejected with a{" "}
            <code className="font-mono">401</code>. Revocation is a soft delete,
            so the key stays in your audit history.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Best practices
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Use a separate key per environment (production, staging, local).</li>
            <li>Store keys in environment variables or a secrets manager.</li>
            <li>
              Rotate by creating a new key, deploying it, then revoking the old
              one.
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#provider-keys"
                className="font-medium underline underline-offset-2"
              >
                Provider keys (BYOK)
              </a>
            </li>
            <li>
              <a
                href="#best-practices"
                className="font-medium underline underline-offset-2"
              >
                Best Practices
              </a>
            </li>
            <li>
              <a
                href="#errors"
                className="font-medium underline underline-offset-2"
              >
                Errors
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="analytics"
        title="Usage & analytics"
        description="Every request through Axion is aggregated into a live analytics dashboard—usage, cost, latency, and reliability—so you can see exactly how your AI traffic behaves and where the money goes."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What it is
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The analytics dashboard rolls up your{" "}
            <a
              href="#log-fields"
              className="font-medium underline underline-offset-2"
            >
              Request Logs
            </a>{" "}
            into charts and summaries. No setup is required beyond sending
            traffic&mdash;tagging requests with metadata unlocks richer
            breakdowns.
          </p>
          <CodeBlock language="text" code={ANALYTICS_NAV} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What you can see
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">View</th>
                  <th className="px-4 py-2 font-medium">What it shows</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {[
                  [
                    "Summary",
                    "Total requests, cost, tokens, average latency, and error count",
                  ],
                  [
                    "Latency percentiles",
                    "p50, p95, and p99 latency across successful calls",
                  ],
                  [
                    "Status codes",
                    "Rate-limited (429), client 4xx, server 5xx, and no-response",
                  ],
                  [
                    "Timeseries",
                    "Requests, cost, latency, tokens, and errors over time",
                  ],
                  [
                    "By provider / model",
                    "Spend and volume grouped by provider and model",
                  ],
                  [
                    "By environment / feature",
                    "Attribution from your metadata tags (untagged shown as (unset))",
                  ],
                  [
                    "Most expensive requests",
                    "The priciest individual requests in the window",
                  ],
                  [
                    "Model failures",
                    "Models ranked by absolute failure count (not just spend)",
                  ],
                  [
                    "Rate-limit headroom",
                    "Latest remaining-quota snapshot per provider from the last hour (not tied to your selected date range)",
                  ],
                ].map(([view, description]) => (
                  <tr key={view}>
                    <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {view}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Ranges &amp; filters
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Choose a time range&mdash;<code className="font-mono">24h</code>,{" "}
            <code className="font-mono">7d</code>,{" "}
            <code className="font-mono">30d</code>, or{" "}
            <code className="font-mono">90d</code>&mdash;and filter by provider,
            model, environment, or feature. Every panel reacts to the shared
            toolbar.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each metric is compared against the immediately preceding equal-length
            window, so you get period-over-period deltas automatically.
          </p>
          <Callout tone="info" title="Failover attempts count separately">
            When a request falls back to another model, each attempt is logged.
            Error and failure charts can look higher than the number of logical
            requests your app sent.
          </Callout>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Unlock attribution with tags
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The by-environment and by-feature breakdowns come from request{" "}
            <a
              href="#metadata"
              className="font-medium underline underline-offset-2"
            >
              metadata
            </a>
            . Tag every request with{" "}
            <code className="font-mono">env</code> and{" "}
            <code className="font-mono">feature</code> to get cost and usage
            attribution.{" "}
            <code className="font-mono">customer_user_id</code> is stored on
            Request Logs for filtering, but analytics does not roll up by
            customer.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
            <li>
              <a
                href="#metadata"
                className="font-medium underline underline-offset-2"
              >
                Tagging requests
              </a>
            </li>
            <li>
              <a
                href="#cost-insights"
                className="font-medium underline underline-offset-2"
              >
                AI Cost Insights
              </a>
            </li>
            <li>
              <a
                href="#failure-intelligence"
                className="font-medium underline underline-offset-2"
              >
                Failure Intelligence
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="response-score"
        title="Response Score"
        description="Every successful chat completion gets a 0–100 quality score that blends signals Axion already records—reliability, latency, and trustworthiness—so you can spot low-quality responses at a glance."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What it is
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Response Score is a per-response quality signal from{" "}
            <span className="font-medium text-foreground">0 to 100</span>, where
            higher is better. It appears on each request in Request Logs and
            requires no configuration.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What it measures
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Component</th>
                  <th className="px-4 py-2 font-medium">Weight</th>
                  <th className="px-4 py-2 font-medium">Based on</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {[
                  [
                    "Reliability",
                    "45%",
                    "Success vs. error, reduced by each retry",
                  ],
                  [
                    "Latency",
                    "20%",
                    "Full marks at ≤2s, decaying toward 60s",
                  ],
                  [
                    "Trustworthiness",
                    "35%",
                    "Hallucination Detection confidence (when sampled)",
                  ],
                ].map(([component, weight, basis]) => (
                  <tr key={component}>
                    <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {component}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {weight}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {basis}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The score is a weighted blend re-normalized over only the components
            present, so a missing signal never drags the score down. If
            Hallucination Detection didn&apos;t sample a request, it&apos;s scored
            on reliability and latency alone.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Where to see it
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Open a request in{" "}
            <a
              href="#log-fields"
              className="font-medium underline underline-offset-2"
            >
              Request Logs
            </a>{" "}
            to see its score and a breakdown of which components contributed.
          </p>
          <CodeBlock language="json" code={RESPONSE_SCORE_JSON} />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The <code className="font-mono">coverage</code> array tells you which
            signals were available&mdash;for example{" "}
            <code className="font-mono">
              [&quot;reliability&quot;, &quot;latency&quot;]
            </code>{" "}
            for an unsampled request.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            When it&apos;s scored
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              Only successful Chat Completions are scored. Responses API
              requests, errored requests, blocked requests, and disconnected
              requests stay unscored.
            </li>
            <li>
              A base score (reliability + latency) is written as soon as the
              request is logged.
            </li>
            <li>
              If Hallucination Detection later evaluates the response,
              trustworthiness is folded in and the score is updated.
            </li>
          </ul>
          <Callout tone="info" title="Not the same as Live Quality or Org AI Quality">
            Response Score is a per-request score on Chat Completions.{" "}
            <a
              href="#auto-routing"
              className="font-medium underline underline-offset-2"
            >
              Intelligent Routing
            </a>{" "}
            uses a separate live quality signal for model ranking.{" "}
            <a
              href="#quality-score"
              className="font-medium underline underline-offset-2"
            >
              AI Quality Score
            </a>{" "}
            is the org-wide rollup of Response Score for the dashboard KPI.
          </Callout>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#quality-score"
                className="font-medium underline underline-offset-2"
              >
                AI Quality Score
              </a>
            </li>
            <li>
              <a
                href="#hallucination"
                className="font-medium underline underline-offset-2"
              >
                Hallucination Detection
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="quality-score"
        title="AI Quality Score"
        description="Your organization's headline quality KPI—a 0–100 rollup of Response Score across all your traffic, with Today / 7-day / 30-day trends and drilldowns by model, provider, and feature."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What it is
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The AI Quality Score aggregates every request&apos;s{" "}
            <a
              href="#response-score"
              className="font-medium underline underline-offset-2"
            >
              Response Score
            </a>{" "}
            into one organization-level number, so you can track quality over
            time and compare across models, providers, and features. It runs on
            data you already have&mdash;no extra model calls.
          </p>
          <CodeBlock language="text" code={QUALITY_SCORE_NAV} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Trends &amp; drilldowns
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <span className="font-medium text-foreground">Today</span> is a
              rolling trailing 24 hours; <span className="font-medium text-foreground">7-day</span>{" "}
              and <span className="font-medium text-foreground">30-day</span>{" "}
              windows are also shown.
            </li>
            <li>Each window includes the change versus the previous equal-length period.</li>
            <li>Drill down by model, provider, or feature tag to see where quality differs.</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Coverage &amp; confidence
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Each score shows how many requests it&apos;s based on&mdash;for
            example &quot;340 of 512 scored&quot;. When fewer than 20 requests
            have been scored in a window, the score is flagged as{" "}
            <span className="font-medium text-foreground">insufficient data</span>{" "}
            rather than shown as a misleading number.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The score is the average Response Score over the window, refreshed
            daily. It has zero impact on the request path. It is not the same as
            the live quality signal used by{" "}
            <a
              href="#auto-routing"
              className="font-medium underline underline-offset-2"
            >
              Intelligent Routing
            </a>
            .
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#response-score"
                className="font-medium underline underline-offset-2"
              >
                Response Score
              </a>
            </li>
            <li>
              <a
                href="#hallucination"
                className="font-medium underline underline-offset-2"
              >
                Hallucination Detection
              </a>
            </li>
            <li>
              <a
                href="#prompt-analytics"
                className="font-medium underline underline-offset-2"
              >
                Prompt Analytics
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="prompt-analytics"
        title="Prompt Analytics"
        description="See how each of your prompts performs—usage, cost, latency, quality, failure rate, and hallucination rate—grouped by prompt name, with a per-version breakdown to compare iterations."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What it is
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Prompt Analytics groups your traffic by prompt so you can answer
            &quot;which prompts are used most, cost the most, are slowest, fail
            most, or score best?&quot; It&apos;s computed from request logs&mdash;no
            extra model calls.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Tag your prompts
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This feature needs two metadata tags on your requests:{" "}
            <code className="font-mono">prompt_name</code> and{" "}
            <code className="font-mono">prompt_version</code>. Both are
            platform-only&mdash;Axion reads them for analytics and strips them
            before forwarding to the provider.
          </p>
          <CodeBlock language="typescript" code={PROMPT_ANALYTICS_TAGS} />
          <Callout tone="info" title="No tags, no data">
            Requests without <code className="font-mono">prompt_name</code>{" "}
            aren&apos;t attributed to a prompt, so they don&apos;t appear in the
            per-prompt rollup.{" "}
            <code className="font-mono">prompt_version</code> alone is ignored—
            always send <code className="font-mono">prompt_name</code> with it.
            The dashboard shows a tag-coverage figure so you know how much of
            your traffic is tagged.
          </Callout>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Metrics per prompt
          </h3>
          <CodeBlock language="text" code={PROMPT_ANALYTICS_NAV} />
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Metric</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {[
                  ["Usage & trend", "Request count and up/down/new vs. the previous window"],
                  ["Average cost", "Cost per request, plus total cost"],
                  ["Average latency", "Typical response time"],
                  ["Quality score", "Average Response Score (0–100) for the prompt"],
                  ["Success / failure rate", "Share of ok vs. errored requests"],
                  ["Hallucination rate", "High-risk share of evaluated responses"],
                ].map(([metric, description]) => (
                  <tr key={metric}>
                    <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {metric}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Leaderboards &amp; version drilldown
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Quick leaderboards surface your top prompts by usage, plus the
            slowest, most expensive, highest failure, and highest hallucination
            prompts. To avoid noise, the rate, latency, and cost boards only rank
            prompts with at least 5 requests.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Select any prompt to compare its versions side by side&mdash;useful
            for confirming a new <code className="font-mono">prompt_version</code>{" "}
            is actually better before you roll it out. Requests that have a
            prompt name but no version appear under{" "}
            <code className="font-mono">(unversioned)</code>.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#metadata"
                className="font-medium underline underline-offset-2"
              >
                Tagging requests
              </a>
            </li>
            <li>
              <a
                href="#response-score"
                className="font-medium underline underline-offset-2"
              >
                Response Score
              </a>
            </li>
            <li>
              <a
                href="#quality-score"
                className="font-medium underline underline-offset-2"
              >
                AI Quality Score
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="failure-intelligence"
        title="Failure Intelligence"
        description="Instead of scrolling through individual errors, Failure Intelligence groups your failures into named clusters—each with a root cause, a suggested fix, a trend, and a severity—so you know what to fix first."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What it is
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Failure Intelligence turns raw failure signals into a short,
            actionable list. It&apos;s fully deterministic&mdash;no LLM
            involved&mdash;and appears as a panel in the Request Analytics view
            under Reliability.
          </p>
          <CodeBlock language="text" code={FAILURE_CLUSTER_EXAMPLE} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What it analyzes
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Clusters are built from three sources:
          </p>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Request errors (rate limits, quota, timeouts, auth, token limits, and more)</li>
            <li>
              <a
                href="#guardrails"
                className="font-medium underline underline-offset-2"
              >
                Guardrail
              </a>{" "}
              blocks (PII, prompt injection, content moderation, keyword, token limit)
            </li>
            <li>
              High-risk{" "}
              <a
                href="#hallucination"
                className="font-medium underline underline-offset-2"
              >
                hallucinations
              </a>{" "}
              (successful responses flagged as high risk)
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What each cluster shows
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Count and trend versus the previous window</li>
            <li>Likely root cause and a suggested fix</li>
            <li>Top affected provider and model</li>
            <li>A computed severity (info, warning, or critical)</li>
          </ul>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Auth, quota, and configuration issues are always treated as
            critical, and any cluster that dominates your failures is escalated.
            Clusters are ranked by severity, then count.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Ranges &amp; filters
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Failure Intelligence reacts to the shared analytics range (
            <code className="font-mono">24h</code>,{" "}
            <code className="font-mono">7d</code>,{" "}
            <code className="font-mono">30d</code>,{" "}
            <code className="font-mono">90d</code>) and filters.
          </p>
          <Callout tone="info" title="Filtered views">
            Filtering by environment or feature narrows request-error and
            hallucination clusters, but guardrail-sourced clusters are omitted in
            those views because guardrail violations aren&apos;t tagged with
            request metadata.
          </Callout>
          <Callout tone="info" title="Failover attempts count separately">
            When a request falls back to another model, each attempt is logged.
            Failure counts can look higher than the number of logical requests
            your app sent.
          </Callout>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Newer context-length failures are grouped under Token Limits. Older
            logs of the same kind may still appear under Invalid Requests.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#analytics"
                className="font-medium underline underline-offset-2"
              >
                Usage &amp; analytics
              </a>
            </li>
            <li>
              <a
                href="#log-fields"
                className="font-medium underline underline-offset-2"
              >
                Request Logs
              </a>
            </li>
            <li>
              <a
                href="#rate-limits"
                className="font-medium underline underline-offset-2"
              >
                Provider Rate Limits
              </a>
            </li>
            <li>
              <a
                href="#guardrails"
                className="font-medium underline underline-offset-2"
              >
                Guardrails
              </a>
            </li>
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ */}
      <Section
        id="cost-insights"
        title="AI Cost Insights"
        description="Plain-language callouts generated from your usage and cost data—like 'gpt-5 usage increased 43% this week' or 'search requests cost 3× more than chat'—so trends surface without you building a single chart."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            What it is
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            AI Cost Insights scans your{" "}
            <a
              href="#log-fields"
              className="font-medium underline underline-offset-2"
            >
              request data
            </a>{" "}
            and writes short, human-readable observations about your spending.
            It&apos;s fully deterministic&mdash;no LLM&mdash;so the same data
            always produces the same insights.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Insights appear as a panel in the Cost Analytics view and react to
            the shared range and filter toolbar.
          </p>
          <CodeBlock language="text" code={COST_INSIGHTS_EXAMPLE} />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Insight types
          </h3>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Type</th>
                  <th className="px-4 py-2 font-medium">What it flags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {[
                  [
                    "Trend",
                    "Spend moved by at least 20% and at least $1 vs. the previous window",
                  ],
                  [
                    "Comparison",
                    "One feature costing at least 2× another",
                  ],
                  [
                    "Top spender",
                    "Your most expensive feature and its share of total spend",
                  ],
                  [
                    "Anomaly",
                    "A detected daily spend spike (unfiltered view only)",
                  ],
                  [
                    "Optimization",
                    "One model accounts for ≥70% of spend — a review hint",
                  ],
                ].map(([type, description]) => (
                  <tr key={type}>
                    <td className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {type}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Insights are ranked by severity and headline metric, and compare the
            current window against the immediately preceding equal-length window.
            At most eight insights are shown at a time.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Ranges &amp; filters
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Choose a range (<code className="font-mono">24h</code>,{" "}
            <code className="font-mono">7d</code>,{" "}
            <code className="font-mono">30d</code>,{" "}
            <code className="font-mono">90d</code>) and filter by provider,
            model, environment, or feature. Tagging requests with{" "}
            <a
              href="#metadata"
              className="font-medium underline underline-offset-2"
            >
              metadata
            </a>{" "}
            makes feature-level insights far more useful.
          </p>
          <Callout tone="info" title="Anomaly insights need the full view">
            Anomaly callouts only appear when no provider, model, environment,
            or feature filter is applied. Clear filters to see spend-spike
            insights.
          </Callout>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Related documentation
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>
              <a
                href="#cost-governance"
                className="font-medium underline underline-offset-2"
              >
                Cost Governance
              </a>
            </li>
            <li>
              <a
                href="#cost-anomaly"
                className="font-medium underline underline-offset-2"
              >
                Cost Anomaly Detection
              </a>
            </li>
            <li>
              <a
                href="#analytics"
                className="font-medium underline underline-offset-2"
              >
                Usage &amp; analytics
              </a>
            </li>
            <li>
              <a
                href="#what-if"
                className="font-medium underline underline-offset-2"
              >
                What-If Calculator
              </a>
            </li>
          </ul>
        </div>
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
