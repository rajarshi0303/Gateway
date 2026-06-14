// Pure request-payload builder shared by the chat client (single model) and the
// compare client (one call per selected model, model overridden). Extracted
// verbatim from the chat client's inline doSend() assembly. Validation that used
// to toast + abort now returns `{ error }`; callers surface it.

import { buildProviderOptions, sanitizeToolChoice } from "./playground-helpers";
import type { ApiMessage } from "./types";
import type { PlaygroundSettings } from "@/lib/validations/prompt-templates";

export type BuiltRequest = { endpoint: string; body: Record<string, unknown> };
export type BuildResult = BuiltRequest | { error: string };

// Build the playground request body + endpoint. `override.model`/`override.apiMode`
// take precedence over the shared settings, so compare can fan the same config
// out across models while keeping everything else identical.
export function buildPlaygroundRequest(
  settings: PlaygroundSettings,
  messages: ApiMessage[],
  override: { model: string; apiMode: "chat" | "responses" },
): BuildResult {
  const { model, apiMode } = override;
  const isResponsesMode = apiMode === "responses";

  // Build reliability controls.
  const validTargets = settings.fallbackTargets.filter((t) => t.model.trim().length > 0);
  const fallbackBody =
    validTargets.length > 0
      ? {
          enabled: true,
          targets: validTargets.map((t) => ({
            provider: t.provider,
            model: t.model.trim(),
          })),
        }
      : undefined;
  const retryBody = settings.retries !== "" ? { maxAttempts: parseInt(settings.retries, 10) } : undefined;
  const timeoutBody =
    settings.totalTimeoutSec !== "" || settings.perAttemptTimeoutSec !== ""
      ? {
          ...(settings.totalTimeoutSec !== "" && {
            totalMs: Math.round(parseFloat(settings.totalTimeoutSec) * 1000),
          }),
          ...(settings.perAttemptTimeoutSec !== "" && {
            perAttemptMs: Math.round(parseFloat(settings.perAttemptTimeoutSec) * 1000),
          }),
        }
      : undefined;

  const validTags = settings.metadataTags.filter((t) => t.key.trim().length > 0);
  const metadataBody =
    validTags.length > 0
      ? Object.fromEntries(validTags.map((t) => [t.key.trim(), t.value]))
      : undefined;

  let responseFormatBody: Record<string, unknown> | undefined;
  if (settings.responseFormatMode === "json_object") {
    responseFormatBody = { type: "json_object" };
  } else if (settings.responseFormatMode === "json_schema") {
    let schema: unknown;
    try {
      schema = JSON.parse(settings.jsonSchemaText || "{}");
    } catch {
      return { error: "JSON Schema is not valid JSON. Fix it before sending." };
    }
    responseFormatBody = {
      type: "json_schema",
      json_schema: {
        name: settings.jsonSchemaName.trim() || "response",
        schema,
        strict: true,
      },
    };
  }

  // Build tool definitions.
  const validTools = settings.tools.filter((t) => t.name.trim().length > 0);
  for (const t of validTools) {
    if (t.parametersText?.trim()) {
      try {
        JSON.parse(t.parametersText);
      } catch {
        return { error: `Tool "${t.name.trim()}" has invalid JSON in parameters. Fix it before sending.` };
      }
    }
  }
  const toolsBody =
    validTools.length > 0
      ? validTools.map((t) => {
          let parameters: Record<string, unknown> = { type: "object", properties: {} };
          try {
            parameters = JSON.parse(t.parametersText || "{}") as Record<string, unknown>;
          } catch {
            /* use default */
          }
          return {
            type: "function" as const,
            function: {
              name: t.name.trim(),
              ...(t.description.trim() && { description: t.description.trim() }),
              parameters,
            },
          };
        })
      : undefined;

  const safeToolChoice = sanitizeToolChoice(settings.toolChoice, validTools);
  // Responses mode supports structured outputs + tools (translated to the
  // Responses shapes by the BFF route); tool round-trips are sent as-is and
  // converted to function_call / function_call_output input items there.
  // Reliability + provider options remain chat-only (intentionally hidden).
  const body: Record<string, unknown> = isResponsesMode
    ? {
        model,
        system: settings.system.trim() || undefined,
        messages,
        temperature: settings.temperature !== "" ? parseFloat(settings.temperature) : undefined,
        maxTokens: settings.maxTokens !== "" ? parseInt(settings.maxTokens, 10) : undefined,
        topP: settings.topP !== "" ? parseFloat(settings.topP) : undefined,
        stream: settings.streamMode,
        metadata: metadataBody,
        responseFormat: responseFormatBody,
        ...(toolsBody && { tools: toolsBody, tool_choice: safeToolChoice }),
        // Reliability: retry + timeout apply to Responses (fallback does not).
        retry: retryBody,
        timeout: timeoutBody,
      }
    : {
        model,
        system: settings.system.trim() || undefined,
        messages,
        temperature: settings.temperature !== "" ? parseFloat(settings.temperature) : undefined,
        maxTokens: settings.maxTokens !== "" ? parseInt(settings.maxTokens, 10) : undefined,
        topP: settings.topP !== "" ? parseFloat(settings.topP) : undefined,
        fallback: fallbackBody,
        retry: retryBody,
        timeout: timeoutBody,
        stream: settings.streamMode,
        providerOptions: buildProviderOptions(
          model,
          settings.extendedThinking,
          settings.thinkingBudget,
          settings.topK,
          settings.serviceTier,
        ),
        metadata: metadataBody,
        responseFormat: responseFormatBody,
        ...(toolsBody && { tools: toolsBody, tool_choice: safeToolChoice }),
        // Intelligent routing envelope — only for the "auto" pseudo-model. The
        // gateway strips it before forwarding upstream. `task` omitted when blank.
        ...(model === "auto" && {
          routing: {
            goal: settings.routingGoal,
            ...(settings.routingTask.trim() && { task: settings.routingTask.trim() }),
          },
        }),
      };

  const endpoint = isResponsesMode ? "/api/playground/responses" : "/api/playground/chat";
  return { endpoint, body };
}
