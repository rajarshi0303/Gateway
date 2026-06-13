// Parse the rate-limit response headers the gateway forwards (captured into
// `lastResponseData.headers` via GATEWAY_HEADERS) into a friendly, provider-
// agnostic view for the Playground Response inspector.
//
// OpenAI uses `x-ratelimit-{limit,remaining,reset}-{requests,tokens}` where
// reset is a duration string (e.g. "6m0s", "1s"). Anthropic uses
// `anthropic-ratelimit-{requests,tokens,input-tokens,output-tokens}-{limit,
// remaining,reset}` where reset is an RFC3339 timestamp. `retry-after`
// (seconds) is universal and present on 429s.

export type RateLimitWindow = {
  label: string;
  remaining: number;
  limit: number;
  resetLabel?: string;
};

export type RateLimitView = {
  provider: "openai" | "anthropic";
  windows: RateLimitWindow[];
  retryAfterSeconds?: number;
};

function toNum(v: string | undefined): number | undefined {
  if (v === undefined) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

// Humanize an Anthropic reset timestamp into "in 1m 5s" relative to now.
function formatTimestampReset(raw: string): string | undefined {
  const ms = new Date(raw).getTime();
  if (!Number.isFinite(ms)) return undefined;
  const secs = Math.round((ms - Date.now()) / 1000);
  if (secs <= 0) return "now";
  if (secs < 60) return `in ${secs}s`;
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return s > 0 ? `in ${m}m ${s}s` : `in ${m}m`;
}

function makeWindow(
  label: string,
  headers: Record<string, string>,
  limitKey: string,
  remainingKey: string,
  resetKey: string,
  resetKind: "duration" | "timestamp",
): RateLimitWindow | null {
  const limit = toNum(headers[limitKey]);
  const remaining = toNum(headers[remainingKey]);
  if (limit === undefined && remaining === undefined) return null;
  const resetRaw = headers[resetKey];
  const resetLabel = resetRaw
    ? resetKind === "duration"
      ? resetRaw
      : formatTimestampReset(resetRaw)
    : undefined;
  return { label, limit: limit ?? 0, remaining: remaining ?? 0, resetLabel };
}

export function parseRateLimit(headers: Record<string, string>): RateLimitView | null {
  const hasAnthropic = Object.keys(headers).some((k) => k.startsWith("anthropic-ratelimit-"));
  const hasOpenAI = Object.keys(headers).some((k) => k.startsWith("x-ratelimit-"));
  if (!hasAnthropic && !hasOpenAI) return null;

  const retryAfterSeconds = toNum(headers["retry-after"]);
  const windows: RateLimitWindow[] = [];

  if (hasAnthropic) {
    const w = [
      makeWindow("Requests", headers, "anthropic-ratelimit-requests-limit", "anthropic-ratelimit-requests-remaining", "anthropic-ratelimit-requests-reset", "timestamp"),
      makeWindow("Tokens", headers, "anthropic-ratelimit-tokens-limit", "anthropic-ratelimit-tokens-remaining", "anthropic-ratelimit-tokens-reset", "timestamp"),
      makeWindow("Input tokens", headers, "anthropic-ratelimit-input-tokens-limit", "anthropic-ratelimit-input-tokens-remaining", "anthropic-ratelimit-input-tokens-reset", "timestamp"),
      makeWindow("Output tokens", headers, "anthropic-ratelimit-output-tokens-limit", "anthropic-ratelimit-output-tokens-remaining", "anthropic-ratelimit-output-tokens-reset", "timestamp"),
    ].filter((x): x is RateLimitWindow => x !== null);
    return { provider: "anthropic", windows: w, ...(retryAfterSeconds !== undefined && { retryAfterSeconds }) };
  }

  windows.push(
    ...[
      makeWindow("Requests", headers, "x-ratelimit-limit-requests", "x-ratelimit-remaining-requests", "x-ratelimit-reset-requests", "duration"),
      makeWindow("Tokens", headers, "x-ratelimit-limit-tokens", "x-ratelimit-remaining-tokens", "x-ratelimit-reset-tokens", "duration"),
      makeWindow("Input tokens", headers, "x-ratelimit-limit-input-tokens", "x-ratelimit-remaining-input-tokens", "x-ratelimit-reset-input-tokens", "duration"),
      makeWindow("Output tokens", headers, "x-ratelimit-limit-output-tokens", "x-ratelimit-remaining-output-tokens", "x-ratelimit-reset-output-tokens", "duration"),
    ].filter((x): x is RateLimitWindow => x !== null),
  );
  return { provider: "openai", windows, ...(retryAfterSeconds !== undefined && { retryAfterSeconds }) };
}
