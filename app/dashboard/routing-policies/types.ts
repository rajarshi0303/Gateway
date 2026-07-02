import type {
  CapabilityKey,
  PolicyOperator,
  Provider,
  RoutingGoal,
} from "@/lib/validations/routing-policies";

export type CatalogModel = {
  provider: Provider;
  model: string;
};

export type PolicyInputTokenRule = {
  operator: PolicyOperator;
  value: number;
  action: { model: string; provider?: Provider };
};

// A policy as returned by GET /routing-policies.
export type RoutingPolicyRow = {
  id: string;
  feature: string | null;
  is_default: boolean;
  goal: RoutingGoal;
  required_capabilities: CapabilityKey[];
  preferred_providers: Provider[];
  preferred_models: string[];
  input_token: PolicyInputTokenRule | null;
  pinned_model: string | null;
  enabled: boolean;
  created_at?: string;
  updated_at?: string;
};
