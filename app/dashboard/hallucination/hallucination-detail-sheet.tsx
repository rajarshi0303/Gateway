"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Clock, Copy, Check, Gauge, MessageSquare, ScrollText } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  PayloadExtractFallback,
  PromptTurnsView,
  ResponseTextView,
} from "@/components/dashboard/prompt-response-view";
import { ProviderLogo } from "@/components/provider-logo";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  extractPromptFromRequestBody,
  extractResponseFromResponseBody,
} from "@/lib/request-log-payload-content";
import { cn } from "@/lib/utils";
import {
  RISK_LABELS,
  type HallucinationEvaluation,
  type RiskLevel,
} from "@/lib/validations/hallucination";
import { GovernanceStatusPill } from "../cost-governance/governance-table-primitives";

type PayloadResponse = {
  request_body: unknown;
  response_body: unknown;
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const RISK_TONE: Record<RiskLevel, "success" | "warning" | "danger"> = {
  low: "success",
  medium: "warning",
  high: "danger",
};

function confidenceTone(confidence: number): string {
  if (confidence >= 70) return "text-emerald-600 dark:text-emerald-400";
  if (confidence >= 40) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

// Payloads live in request_log_payloads (1:1 with request_logs), keyed by the
// same id the evaluation carries. Reuses the Request Logs payload endpoint —
// present only when the org enabled payload logging.
async function fetchPayload(id: string): Promise<PayloadResponse> {
  const res = await fetch(`/api/request-logs/${id}/payload`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Failed to load request payload.");
  }
  return (await res.json()) as PayloadResponse;
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button
      onClick={copy}
      className="ml-1 inline-flex items-center rounded p-0.5 text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
      aria-label="Copy"
    >
      {copied ? (
        <Check className="size-3 text-emerald-500" />
      ) : (
        <Copy className="size-3" />
      )}
    </button>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {Icon ? (
          <div className="flex size-7 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground">
            <Icon className="size-3.5" />
          </div>
        ) : null}
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function PromptBody({ body }: { body: unknown }) {
  if (body == null) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed border-border/60 py-8 text-xs text-muted-foreground/60">
        Not captured
      </div>
    );
  }

  const turns = extractPromptFromRequestBody(body);
  if (!turns) return <PayloadExtractFallback label="prompt" />;
  return <PromptTurnsView turns={turns} />;
}

function ResponseBody({ body }: { body: unknown }) {
  if (body == null) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed border-border/60 py-8 text-xs text-muted-foreground/60">
        Not captured
      </div>
    );
  }

  const text = extractResponseFromResponseBody(body);
  if (!text) return <PayloadExtractFallback label="response" />;
  return <ResponseTextView text={text} />;
}

export function HallucinationDetailSheet({
  evaluation,
  open,
  onOpenChange,
}: {
  evaluation: HallucinationEvaluation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["request-log-payload", evaluation?.id],
    queryFn: () => fetchPayload(evaluation!.id),
    staleTime: Infinity,
    enabled: open && !!evaluation,
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        {evaluation ? (
          <>
            {/* Header */}
            <div className="flex flex-col gap-3 border-b border-border/50 bg-muted/20 px-5 pb-5 pt-5">
              <SheetTitle className="sr-only">
                Hallucination evaluation — {evaluation.model}
              </SheetTitle>
              <SheetDescription className="sr-only">
                Confidence and risk verdict for request {evaluation.id}
              </SheetDescription>

              <div className="flex items-center justify-between gap-3">
                <GovernanceStatusPill
                  label={RISK_LABELS[evaluation.hallucination_risk]}
                  tone={RISK_TONE[evaluation.hallucination_risk]}
                />
                <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-background/80 px-2.5 py-1">
                  <ProviderLogo provider={evaluation.provider} size={16} />
                  <span className="text-xs font-medium text-muted-foreground">
                    {evaluation.provider}
                  </span>
                </div>
              </div>

              <div className="font-mono text-lg font-semibold leading-tight tracking-tight text-foreground">
                {evaluation.model}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Clock className="size-3.5 shrink-0" />
                  {dateFormatter.format(new Date(evaluation.hallucination_evaluated_at))}
                </span>
                <span className="flex items-center gap-0.5 font-mono">
                  <span className="text-muted-foreground/50">#</span>
                  <span className="text-foreground/80">
                    {evaluation.id.slice(0, 18)}
                    {evaluation.id.length > 18 ? "…" : ""}
                  </span>
                  <CopyButton value={evaluation.id} />
                </span>
              </div>
            </div>

            {/* Body */}
            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
              <Section title="Verdict" icon={Gauge}>
                <div className="overflow-hidden rounded-lg border border-border/60 bg-card shadow-sm">
                  <div className="flex items-center justify-between gap-4 border-b border-border/50 bg-muted/10 px-4 py-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-medium text-muted-foreground">
                        Confidence
                      </span>
                      <span
                        className={cn(
                          "font-mono text-2xl font-bold tabular-nums tracking-tight",
                          confidenceTone(evaluation.hallucination_confidence),
                        )}
                      >
                        {evaluation.hallucination_confidence}%
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        Higher = more trustworthy
                      </span>
                    </div>
                    <GovernanceStatusPill
                      label={RISK_LABELS[evaluation.hallucination_risk]}
                      tone={RISK_TONE[evaluation.hallucination_risk]}
                    />
                  </div>
                  <p className="px-4 py-4 text-sm leading-relaxed text-foreground">
                    {evaluation.hallucination_explanation ?? (
                      <span className="text-muted-foreground">
                        No explanation recorded.
                      </span>
                    )}
                  </p>
                </div>
              </Section>

              {/* Prompt / Response (extracted from captured payloads) */}
              <Section title="Prompt & Response" icon={MessageSquare}>
                {isPending ? (
                  <div className="flex flex-col gap-3">
                    <Skeleton className="h-8 w-40 rounded-md" />
                    <Skeleton className="h-40 w-full rounded-lg" />
                  </div>
                ) : isError ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                    {error instanceof Error
                      ? error.message
                      : "Failed to load request payload."}
                  </div>
                ) : data.request_body == null && data.response_body == null ? (
                  <div className="rounded-lg border border-dashed border-border/60 bg-muted/20 px-4 py-5 text-center">
                    <p className="text-sm text-muted-foreground">
                      No payload captured for this request.
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground/60">
                      Enable payload logging in Organization settings to capture
                      prompts and responses for future calls.
                    </p>
                  </div>
                ) : (
                  <Tabs defaultValue="prompt" className="w-full">
                    <TabsList className="mb-3 h-8 w-full justify-start gap-0 rounded-lg bg-muted/50 p-0.5">
                      <TabsTrigger
                        value="prompt"
                        className="h-7 flex-none rounded-md px-3 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm"
                      >
                        Prompt
                      </TabsTrigger>
                      <TabsTrigger
                        value="response"
                        className="h-7 flex-none rounded-md px-3 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm"
                      >
                        Response
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent value="prompt" className="mt-0">
                      <PromptBody body={data.request_body} />
                    </TabsContent>
                    <TabsContent value="response" className="mt-0">
                      <ResponseBody body={data.response_body} />
                    </TabsContent>
                  </Tabs>
                )}
              </Section>

              {/* Jump to this request in Request Logs. A hallucination
                  evaluation's id IS its request_logs id, so ?requestId= opens
                  the matching Request Details drawer there. */}
              <Button asChild variant="outline" className="h-9 w-full text-xs">
                <Link href={`/dashboard/request-logs?requestId=${evaluation.id}`}>
                  <ScrollText className="size-3.5" />
                  View in Request Logs
                </Link>
              </Button>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
