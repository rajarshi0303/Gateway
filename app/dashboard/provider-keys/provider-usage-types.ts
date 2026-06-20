import type { ProviderName } from "@/lib/validations/provider-keys";

export type ProviderUsageDay = {
  bucket: string;
  requests: number;
  cost: number;
};

export type ProviderUsageSummary = {
  totalRequests: number;
  totalCost: number;
  series: ProviderUsageDay[];
};

export type ProviderUsageByProvider = Record<ProviderName, ProviderUsageSummary>;

export const EMPTY_PROVIDER_USAGE: ProviderUsageSummary = {
  totalRequests: 0,
  totalCost: 0,
  series: [],
};

export function emptyProviderUsageMap(): ProviderUsageByProvider {
  return {
    openai: { ...EMPTY_PROVIDER_USAGE },
    anthropic: { ...EMPTY_PROVIDER_USAGE },
  };
}

export function currentMonthLabel(): string {
  return new Date().toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}
