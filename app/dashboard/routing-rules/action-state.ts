export type CreateRoutingRuleResult =
  | { ok: true }
  | { ok: false; error: string };

export type DeleteRoutingRuleResult =
  | { ok: true }
  | { ok: false; error: string };
