"use client";

import { useState } from "react";
import Link from "next/link";

import { CodeBlock } from "@/components/code-block";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Message = { role: string; content: string };

export type PlaygroundCodeProps = {
  model: string;
  system: string;
  messages: Message[];
  temperature: string;
  maxTokens: string;
  topP: string;
  gatewayUrl: string;
};

type Lang = "typescript" | "python" | "curl";

const TABS: { key: Lang; label: string }[] = [
  { key: "typescript", label: "TypeScript" },
  { key: "python", label: "Python" },
  { key: "curl", label: "curl" },
];

export function PlaygroundCode(props: PlaygroundCodeProps) {
  const [lang, setLang] = useState<Lang>("typescript");

  const snippet =
    lang === "typescript"
      ? buildTS(props)
      : lang === "python"
        ? buildPython(props)
        : buildCurl(props);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-base">Code</CardTitle>
            <p className="text-xs text-muted-foreground">
              Equivalent request using the OpenAI SDK. Replace{" "}
              <code className="font-mono">YOUR_API_KEY</code> with a key from{" "}
              <Link
                href="/dashboard/api-keys"
                className="underline underline-offset-2 hover:text-foreground"
              >
                API Keys
              </Link>
              .
            </p>
          </div>
          {/* Language tabs */}
          <div className="flex items-center gap-1 rounded-lg border border-border p-1">
            {TABS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setLang(key)}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                  lang === key
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <CodeBlock language={lang} code={snippet} />
      </CardContent>
    </Card>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function resolvedMsgs(
  system: string,
  messages: Message[],
): { role: string; content: string }[] {
  const out: { role: string; content: string }[] = [];
  if (system.trim()) out.push({ role: "system", content: system.trim() });
  const nonempty = messages.filter((m) => m.content.trim());
  if (nonempty.length === 0) {
    out.push({ role: "user", content: "Your message here" });
  } else {
    out.push(...nonempty);
  }
  return out;
}

function truncated(msgs: { role: string; content: string }[], limit: number) {
  if (msgs.length <= limit) return { shown: msgs, omitted: 0 };
  return {
    shown: [...msgs.slice(0, Math.floor(limit / 2)), ...msgs.slice(-1)],
    omitted: msgs.length - Math.floor(limit / 2) - 1,
  };
}

// ── TypeScript ────────────────────────────────────────────────────────────────

function buildTS(p: PlaygroundCodeProps): string {
  const key = "YOUR_API_KEY";
  const base = p.gatewayUrl || "https://your-gateway.com";
  const { shown, omitted } = truncated(resolvedMsgs(p.system, p.messages), 8);

  const msgLines: string[] = shown.flatMap((m, i) => {
    const line = `    { role: "${m.role}", content: ${JSON.stringify(m.content)} },`;
    // Insert omitted comment before the final message when there's a gap
    if (omitted > 0 && i === shown.length - 1) {
      return [`    // … ${omitted} more message${omitted > 1 ? "s" : ""}`, line];
    }
    return [line];
  });

  const params: string[] = [];
  if (p.temperature !== "")
    params.push(`  temperature: ${parseFloat(p.temperature)},`);
  if (p.maxTokens !== "")
    params.push(`  max_tokens: ${parseInt(p.maxTokens, 10)},`);
  if (p.topP !== "") params.push(`  top_p: ${parseFloat(p.topP)},`);

  return [
    `import OpenAI from "openai";`,
    ``,
    `const client = new OpenAI({`,
    `  apiKey: "${key}",`,
    `  baseURL: "${base}/openai/v1",`,
    `});`,
    ``,
    `const stream = await client.chat.completions.create({`,
    `  model: "${p.model}",`,
    `  messages: [`,
    ...msgLines,
    `  ],`,
    ...params,
    `  stream: true,`,
    `  stream_options: { include_usage: true },`,
    `});`,
    ``,
    `for await (const chunk of stream) {`,
    `  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");`,
    `}`,
  ].join("\n");
}

// ── Python ────────────────────────────────────────────────────────────────────

function buildPython(p: PlaygroundCodeProps): string {
  const key = "YOUR_API_KEY";
  const base = p.gatewayUrl || "https://your-gateway.com";
  const { shown, omitted } = truncated(resolvedMsgs(p.system, p.messages), 8);

  const msgLines: string[] = shown.flatMap((m, i) => {
    const line = `        {"role": "${m.role}", "content": ${JSON.stringify(m.content)}},`;
    if (omitted > 0 && i === shown.length - 1) {
      return [
        `        # … ${omitted} more message${omitted > 1 ? "s" : ""}`,
        line,
      ];
    }
    return [line];
  });

  const params: string[] = [];
  if (p.temperature !== "")
    params.push(`    temperature=${parseFloat(p.temperature)},`);
  if (p.maxTokens !== "")
    params.push(`    max_tokens=${parseInt(p.maxTokens, 10)},`);
  if (p.topP !== "") params.push(`    top_p=${parseFloat(p.topP)},`);

  return [
    `from openai import OpenAI`,
    ``,
    `client = OpenAI(`,
    `    api_key="${key}",`,
    `    base_url="${base}/openai/v1",`,
    `)`,
    ``,
    `stream = client.chat.completions.create(`,
    `    model="${p.model}",`,
    `    messages=[`,
    ...msgLines,
    `    ],`,
    ...params,
    `    stream=True,`,
    `)`,
    ``,
    `for chunk in stream:`,
    `    print(chunk.choices[0].delta.content or "", end="", flush=True)`,
  ].join("\n");
}

// ── curl ──────────────────────────────────────────────────────────────────────

function buildCurl(p: PlaygroundCodeProps): string {
  const key = "YOUR_API_KEY";
  const base = p.gatewayUrl || "https://your-gateway.com";

  // curl is for quick testing — cap at last 6 messages to keep it readable.
  const allMsgs = resolvedMsgs(p.system, p.messages);
  const msgs = allMsgs.length > 6 ? allMsgs.slice(-6) : allMsgs;

  const body: Record<string, unknown> = { model: p.model, messages: msgs };
  if (p.temperature !== "") body.temperature = parseFloat(p.temperature);
  if (p.maxTokens !== "") body.max_tokens = parseInt(p.maxTokens, 10);
  if (p.topP !== "") body.top_p = parseFloat(p.topP);

  // Indent body lines after the first to align with the opening quote.
  const json = JSON.stringify(body, null, 2)
    .split("\n")
    .map((line, i) => (i === 0 ? line : `    ${line}`))
    .join("\n");

  return [
    `curl ${base}/openai/v1/chat/completions \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -H "Authorization: Bearer ${key}" \\`,
    `  -d '${json}'`,
  ].join("\n");
}
