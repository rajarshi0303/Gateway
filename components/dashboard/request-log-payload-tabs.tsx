"use client";

import { useState } from "react";

import { CodeBlock } from "@/components/code-block";
import {
  PayloadExtractFallback,
  PromptTurnsView,
  ResponseTextView,
} from "@/components/dashboard/prompt-response-view";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  extractPromptFromRequestBody,
  extractResponseFromResponseBody,
} from "@/lib/request-log-payload-content";

const tabTriggerClass =
  "h-7 flex-none rounded-md px-3 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm";

function PromptBody({
  body,
  rawAvailable,
}: {
  body: unknown;
  rawAvailable: boolean;
}) {
  if (body == null) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed border-border/60 py-8 text-xs text-muted-foreground/60">
        Not captured
      </div>
    );
  }

  const turns = extractPromptFromRequestBody(body);
  if (!turns) {
    return (
      <PayloadExtractFallback label="prompt" rawAvailable={rawAvailable} />
    );
  }
  return <PromptTurnsView turns={turns} />;
}

function ResponseBody({
  body,
  rawAvailable,
}: {
  body: unknown;
  rawAvailable: boolean;
}) {
  if (body == null) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed border-border/60 py-8 text-xs text-muted-foreground/60">
        Not captured
      </div>
    );
  }

  const text = extractResponseFromResponseBody(body);
  if (!text) {
    return (
      <PayloadExtractFallback label="response" rawAvailable={rawAvailable} />
    );
  }
  return <ResponseTextView text={text} />;
}

function RawPayloadBody({ body }: { body: unknown }) {
  if (body == null) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed border-border/60 py-8 text-xs text-muted-foreground/60">
        Not captured
      </div>
    );
  }
  return <CodeBlock language="json" code={JSON.stringify(body, null, 2)} />;
}

function RawToggle({
  checked,
  onCheckedChange,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
      <span>Raw</span>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-label="Show raw JSON payload"
      />
    </label>
  );
}

export function payloadSectionTitle(showRaw: boolean): string {
  return showRaw ? "Request & Response" : "Prompt & Response";
}

export function RequestLogPayloadTabs({
  requestBody,
  responseBody,
  isPending,
  isError,
  error,
  includeRawTab = true,
  showRaw: showRawProp,
  onShowRawChange,
  emptyMessage = "No payload captured for this request.",
}: {
  requestBody: unknown;
  responseBody: unknown;
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  includeRawTab?: boolean;
  showRaw?: boolean;
  onShowRawChange?: (showRaw: boolean) => void;
  emptyMessage?: string;
}) {
  const [uncontrolledShowRaw, setUncontrolledShowRaw] = useState(false);
  const isControlled = showRawProp !== undefined && onShowRawChange !== undefined;
  const showRaw = isControlled ? showRawProp : uncontrolledShowRaw;
  const setShowRaw = (value: boolean) => {
    if (isControlled) onShowRawChange(value);
    else setUncontrolledShowRaw(value);
  };

  if (isPending) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-48 rounded-md" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
        {error instanceof Error ? error.message : "Failed to load request payload."}
      </div>
    );
  }

  if (requestBody == null && responseBody == null) {
    return (
      <div className="rounded-lg border border-dashed border-border/60 bg-muted/20 px-4 py-5 text-center">
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        <p className="mt-1 text-xs text-muted-foreground/60">
          Enable payload logging in Organization settings to capture prompts and
          responses for future calls.
        </p>
      </div>
    );
  }

  const rawAvailable = includeRawTab;
  const inputTabLabel = showRaw ? "Request" : "Prompt";

  return (
    <Tabs defaultValue="prompt" className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <TabsList className="h-8 justify-start gap-0 rounded-lg bg-muted/50 p-0.5">
          <TabsTrigger value="prompt" className={tabTriggerClass}>
            {inputTabLabel}
          </TabsTrigger>
          <TabsTrigger value="response" className={tabTriggerClass}>
            Response
          </TabsTrigger>
        </TabsList>

        {includeRawTab ? (
          <RawToggle checked={showRaw} onCheckedChange={setShowRaw} />
        ) : null}
      </div>

      <TabsContent value="prompt" className="mt-0">
        {showRaw ? (
          <RawPayloadBody body={requestBody} />
        ) : (
          <PromptBody body={requestBody} rawAvailable={rawAvailable} />
        )}
      </TabsContent>
      <TabsContent value="response" className="mt-0">
        {showRaw ? (
          <RawPayloadBody body={responseBody} />
        ) : (
          <ResponseBody body={responseBody} rawAvailable={rawAvailable} />
        )}
      </TabsContent>
    </Tabs>
  );
}
