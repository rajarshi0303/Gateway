// Observability headers the gateway attaches to every proxied response.
// Forwarded verbatim from the upstream response to the browser so the
// playground UI can display rate-limit and request-id data.
export const GATEWAY_HEADERS = [
  "x-request-id",
  "x-ratelimit-limit-requests",
  "x-ratelimit-remaining-requests",
  "x-ratelimit-reset-requests",
  "x-ratelimit-limit-tokens",
  "x-ratelimit-remaining-tokens",
  "x-ratelimit-reset-tokens",
  "x-ratelimit-limit-input-tokens",
  "x-ratelimit-remaining-input-tokens",
  "x-ratelimit-reset-input-tokens",
  "x-ratelimit-limit-output-tokens",
  "x-ratelimit-remaining-output-tokens",
  "x-ratelimit-reset-output-tokens",
  "anthropic-ratelimit-requests-limit",
  "anthropic-ratelimit-requests-remaining",
  "anthropic-ratelimit-requests-reset",
  "anthropic-ratelimit-tokens-limit",
  "anthropic-ratelimit-tokens-remaining",
  "anthropic-ratelimit-tokens-reset",
  "anthropic-ratelimit-input-tokens-limit",
  "anthropic-ratelimit-input-tokens-remaining",
  "anthropic-ratelimit-input-tokens-reset",
  "anthropic-ratelimit-output-tokens-limit",
  "anthropic-ratelimit-output-tokens-remaining",
  "anthropic-ratelimit-output-tokens-reset",
  "retry-after",
] as const;

export type GatewayHeaderName = (typeof GATEWAY_HEADERS)[number];
