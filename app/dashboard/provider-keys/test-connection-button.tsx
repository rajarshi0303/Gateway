"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PROVIDER_LABELS,
  type ProviderName,
} from "@/lib/validations/provider-keys";
import { testProviderKey } from "./actions";

export function TestConnectionButton({ provider }: { provider: ProviderName }) {
  const [isPending, startTransition] = useTransition();
  const label = PROVIDER_LABELS[provider];

  function handleTest() {
    startTransition(async () => {
      const result = await testProviderKey(provider);
      if (result.ok) {
        toast.success(
          `${label} key is valid — ${result.modelCount.toLocaleString()} models reachable in ${result.latencyMs}ms.`,
        );
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleTest}
      disabled={isPending}
    >
      {isPending ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <Zap className="size-3.5" />
      )}
      {isPending ? "Testing…" : "Test connection"}
    </Button>
  );
}
