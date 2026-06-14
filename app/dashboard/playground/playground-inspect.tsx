"use client";

import { Eye } from "lucide-react";

import { cn } from "@/lib/utils";
import { parseRateLimit } from "./rate-limit";
import type { RoutingInfo, ToolCallItem, Usage } from "./types";

// Presentational renderers for the inspector tabs, shared by the chat playground
// side panel and the compare per-column dialog so both render identically. Each
// owns its own container (side panel vs modal); these are the leaf bodies.

export function RequestInspect({ body }: { body: Record<string, unknown> | null }) {
  if (body === null) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <Eye className="size-8 text-muted-foreground/30" />
        <p className="text-sm text-muted-foreground">Send a message to see the request payload.</p>
      </div>
    );
  }
  return (
    <pre className="max-h-[70vh] overflow-auto rounded-lg bg-muted/50 p-3 font-mono text-xs leading-relaxed">
      {JSON.stringify(body, null, 2)}
    </pre>
  );
}

export type ResponseInspectData = {
  content: string;
  toolCalls?: ToolCallItem[];
  usage: Usage;
  headers: Record<string, string>;
  routing?: RoutingInfo;
};

// The routing decision surfaced for model "auto". Rendered above the response
// JSON so the user sees what intelligent routing picked.
function RoutingDecision({ routing }: { routing: RoutingInfo }) {
  const rows: [string, string | undefined][] = [
    ["Requested Model", routing.requested_model],
    ["Resolved Provider", routing.resolved_provider],
    ["Resolved Model", routing.resolved_model],
    ["Routing Goal", routing.goal],
    ["Routing Reason", routing.reason],
  ];
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3">
      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        Routing decision
      </p>
      <dl className="flex flex-col gap-1 text-xs">
        {rows.map(([label, value]) =>
          value ? (
            <div key={label} className="flex items-start justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right font-mono text-foreground">{value}</dd>
            </div>
          ) : null,
        )}
      </dl>
    </div>
  );
}

export function ResponseInspect({ data }: { data: ResponseInspectData | null }) {
  if (data === null) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <Eye className="size-8 text-muted-foreground/30" />
        <p className="text-sm text-muted-foreground">Send a message to see the response data.</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {data.routing && <RoutingDecision routing={data.routing} />}
      {(() => {
        const rl = parseRateLimit(data.headers);
        if (!rl || (rl.windows.length === 0 && rl.retryAfterSeconds === undefined)) return null;
        return (
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3">
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Rate limits · {rl.provider === "openai" ? "OpenAI" : "Anthropic"}
            </p>
            {rl.retryAfterSeconds !== undefined && (
              <div className="rounded-md border border-destructive/30 bg-destructive/5 px-2.5 py-1.5 text-xs font-medium text-destructive">
                Rate limited — retry after {rl.retryAfterSeconds}s
              </div>
            )}
            {rl.windows.map((w) => {
              const pct = w.limit > 0 ? Math.max(0, Math.min(100, (w.remaining / w.limit) * 100)) : 0;
              const low = pct < 10;
              return (
                <div key={w.label} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{w.label}</span>
                    <span className="font-mono text-foreground">
                      {w.remaining.toLocaleString()} / {w.limit.toLocaleString()}
                      {w.resetLabel ? (
                        <span className="ml-1.5 text-muted-foreground">· resets {w.resetLabel}</span>
                      ) : null}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", low ? "bg-destructive" : "bg-brand")}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}
      <pre className="max-h-[70vh] overflow-auto rounded-lg bg-muted/50 p-3 font-mono text-xs leading-relaxed">
        {JSON.stringify(
          {
            ...(data.toolCalls?.length && { toolCalls: data.toolCalls }),
            content: data.content,
            usage: {
              promptTokens: data.usage.promptTokens,
              ...(data.usage.cachedTokens ? { cachedTokens: data.usage.cachedTokens } : {}),
              completionTokens: data.usage.completionTokens,
              ...(data.usage.reasoningTokens ? { reasoningTokens: data.usage.reasoningTokens } : {}),
              totalTokens: data.usage.promptTokens + data.usage.completionTokens,
              ...(data.usage.costUsd !== undefined ? { costUsd: data.usage.costUsd } : {}),
            },
            ...(Object.keys(data.headers).length > 0 && { headers: data.headers }),
          },
          null,
          2,
        )}
      </pre>
    </div>
  );
}
