"use client";

import Link from "next/link";
import { ArrowUpRight, Terminal } from "lucide-react";

import { CodeBlock } from "@/components/code-block";

const CURL_SNIPPET = `curl https://api.your-domain.com/openai/v1/chat/completions \\
  -H "Authorization: Bearer $AI_GATE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "gpt-4o",
    "messages": [{ "role": "user", "content": "Hello!" }]
  }'`;

const NODE_SNIPPET = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_GATE_API_URL,
  apiKey: process.env.AI_GATE_API_KEY, // ag_live_…
});

const response = await client.chat.completions.create({
  model: "gpt-4o",
  messages: [{ role: "user", content: "Hello!" }],
});`;

export function ApiKeysQuickStart() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          Quick start
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Drop your key into any OpenAI-compatible client — same surface as
          production traffic
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/50 bg-muted/20 px-5 py-4">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground">
            <Terminal className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Authenticate with{" "}
              <code className="font-mono text-xs">Authorization: Bearer</code>
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Store keys in environment variables on your server. Never embed{" "}
              <code className="font-mono text-[11px]">ag_live_</code> keys in
              client-side code or mobile apps.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <CodeBlock language="Node.js" code={NODE_SNIPPET} />
          <CodeBlock language="cURL" code={CURL_SNIPPET} />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/50 bg-muted/20 px-5 py-3">
          <p className="text-[11px] text-muted-foreground">
            Full integration guide with Python, streaming, and error handling
          </p>
          <Link
            href="/docs"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-brand-strong transition-colors hover:text-brand-strong/80"
          >
            View documentation
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
