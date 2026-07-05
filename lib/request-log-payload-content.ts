// Extract human-readable prompt and response text from stored request_log
// payloads (OpenAI-shaped chat, completions, and Responses API bodies).

export type PayloadTurn = {
  role: string;
  content: string;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value != null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function formatContentPart(part: Record<string, unknown>): string {
  const type = typeof part.type === "string" ? part.type : "";

  if (
    (type === "text" || type === "input_text" || type === "output_text") &&
    typeof part.text === "string"
  ) {
    return part.text;
  }

  if (type === "image_url" || type === "image") return "[image]";

  if (type === "tool_use" || type === "function_call") {
    const name = typeof part.name === "string" ? part.name : "tool";
    const args =
      typeof part.arguments === "string"
        ? part.arguments
        : typeof part.input === "string"
          ? part.input
          : "";
    return `[tool call: ${name}${args ? `(${args})` : ""}]`;
  }

  if (type === "tool_result" || type === "function_call_output") {
    const output = part.content ?? part.output;
    if (typeof output === "string") return `[tool result]\n${output}`;
    if (Array.isArray(output)) {
      const text = output
        .map((item) => {
          const record = asRecord(item);
          return record ? formatContentPart(record) : "";
        })
        .filter(Boolean)
        .join("\n");
      return text ? `[tool result]\n${text}` : "[tool result]";
    }
    return "[tool result]";
  }

  if (typeof part.content === "string") return part.content;

  return "";
}

function formatMessageContent(content: unknown): string {
  if (content == null) return "";
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        const record = asRecord(part);
        return record ? formatContentPart(record) : typeof part === "string" ? part : "";
      })
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

function formatToolCalls(toolCalls: unknown): string {
  if (!Array.isArray(toolCalls) || toolCalls.length === 0) return "";

  const lines = toolCalls
    .map((call) => {
      const record = asRecord(call);
      if (!record) return "";
      const fn = asRecord(record.function);
      const name =
        (fn && typeof fn.name === "string" ? fn.name : null) ??
        (typeof record.name === "string" ? record.name : "tool");
      const args =
        (fn && typeof fn.arguments === "string" ? fn.arguments : null) ??
        (typeof record.arguments === "string" ? record.arguments : "");
      return `[tool call: ${name}${args ? `(${args})` : ""}]`;
    })
    .filter(Boolean);

  return lines.join("\n");
}

function messageToTurn(message: Record<string, unknown>): PayloadTurn | null {
  const role = typeof message.role === "string" ? message.role : "unknown";
  const text = [
    formatMessageContent(message.content),
    formatToolCalls(message.tool_calls),
  ]
    .filter(Boolean)
    .join("\n")
    .trim();

  if (!text) return null;
  return { role, content: text };
}

function extractFromResponsesInput(input: unknown[]): PayloadTurn[] {
  const turns: PayloadTurn[] = [];

  for (const item of input) {
    const record = asRecord(item);
    if (!record) continue;

    if (typeof record.role === "string" && record.content != null) {
      const content = formatMessageContent(record.content).trim();
      if (content) turns.push({ role: record.role, content });
      continue;
    }

    if (record.type === "function_call") {
      const name = typeof record.name === "string" ? record.name : "tool";
      const args = typeof record.arguments === "string" ? record.arguments : "";
      turns.push({
        role: "assistant",
        content: `[tool call: ${name}${args ? `(${args})` : ""}]`,
      });
      continue;
    }

    if (record.type === "function_call_output") {
      const output =
        typeof record.output === "string"
          ? record.output
          : formatMessageContent(record.output);
      if (output.trim()) {
        turns.push({ role: "tool", content: output.trim() });
      }
      continue;
    }

    if (record.type === "message" && Array.isArray(record.content)) {
      const content = record.content
        .map((part) => {
          const partRecord = asRecord(part);
          return partRecord ? formatContentPart(partRecord) : "";
        })
        .filter(Boolean)
        .join("\n")
        .trim();
      const role = typeof record.role === "string" ? record.role : "assistant";
      if (content) turns.push({ role, content });
    }
  }

  return turns;
}

function extractTextFromSse(sse: string): string | null {
  const chunks: string[] = [];

  for (const block of sse.split("\n\n")) {
    for (const line of block.split("\n")) {
      const trimmed = line.replace(/\r$/, "");
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).replace(/^ /, "");
      if (data === "[DONE]") continue;

      try {
        const parsed = asRecord(JSON.parse(data));
        if (!parsed) continue;

        const choices = Array.isArray(parsed.choices) ? parsed.choices : [];
        for (const choice of choices) {
          const choiceRecord = asRecord(choice);
          if (!choiceRecord) continue;

          const delta = asRecord(choiceRecord.delta);
          if (delta && typeof delta.content === "string") {
            chunks.push(delta.content);
          }

          const message = asRecord(choiceRecord.message);
          if (message) {
            const content = formatMessageContent(message.content).trim();
            if (content) chunks.push(content);
          }
        }

        const output = Array.isArray(parsed.output) ? parsed.output : [];
        for (const item of output) {
          const itemRecord = asRecord(item);
          if (!itemRecord) continue;
          if (itemRecord.type === "output_text" && typeof itemRecord.text === "string") {
            chunks.push(itemRecord.text);
          }
        }
      } catch {
        // Malformed SSE chunk — skip.
      }
    }
  }

  const text = chunks.join("").trim();
  return text.length > 0 ? text : null;
}

export function extractPromptFromRequestBody(body: unknown): PayloadTurn[] | null {
  const record = asRecord(body);
  if (!record) return null;

  if (Array.isArray(record.messages)) {
    const turns = record.messages
      .map((message) => asRecord(message))
      .filter((message): message is Record<string, unknown> => message != null)
      .map(messageToTurn)
      .filter((turn): turn is PayloadTurn => turn != null);
    return turns.length > 0 ? turns : null;
  }

  if (typeof record.prompt === "string" && record.prompt.trim().length > 0) {
    return [{ role: "prompt", content: record.prompt.trim() }];
  }

  if (Array.isArray(record.input)) {
    const turns = extractFromResponsesInput(record.input);
    return turns.length > 0 ? turns : null;
  }

  return null;
}

export function extractResponseFromResponseBody(body: unknown): string | null {
  const record = asRecord(body);
  if (!record) return null;

  if (typeof record.error === "string" && record.error.trim().length > 0) {
    return record.error.trim();
  }

  if (record.stream === true && typeof record.body === "string") {
    return (
      extractTextFromSse(record.body) ??
      (record.truncated === true
        ? "[Streaming response truncated — view full payload in Request Logs]"
        : "[Streaming response — view full payload in Request Logs]")
    );
  }

  if (Array.isArray(record.choices) && record.choices.length > 0) {
    const choice = asRecord(record.choices[0]);
    if (!choice) return null;

    const message = asRecord(choice.message);
    if (message) {
      const content = [
        formatMessageContent(message.content),
        formatToolCalls(message.tool_calls),
      ]
        .filter(Boolean)
        .join("\n")
        .trim();
      if (content) return content;
    }

    if (typeof choice.text === "string" && choice.text.trim().length > 0) {
      return choice.text.trim();
    }
  }

  if (Array.isArray(record.output)) {
    const parts = record.output.flatMap((item) => {
      const itemRecord = asRecord(item);
      if (!itemRecord) return [];

      if (itemRecord.type === "output_text" && typeof itemRecord.text === "string") {
        return [itemRecord.text];
      }

      if (itemRecord.type === "message" && Array.isArray(itemRecord.content)) {
        return itemRecord.content
          .map((part) => {
            const partRecord = asRecord(part);
            return partRecord ? formatContentPart(partRecord) : "";
          })
          .filter(Boolean);
      }

      if (itemRecord.type === "function_call") {
        const name = typeof itemRecord.name === "string" ? itemRecord.name : "tool";
        const args =
          typeof itemRecord.arguments === "string" ? itemRecord.arguments : "";
        return [`[tool call: ${name}${args ? `(${args})` : ""}]`];
      }

      return [];
    });

    const text = parts.join("").trim();
    if (text) return text;
  }

  return null;
}
