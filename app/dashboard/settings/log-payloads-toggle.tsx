"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

export function LogPayloadsToggle({
  initialEnabled,
}: {
  initialEnabled: boolean;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    if (isPending) return;
    const next = !enabled;
    // Optimistic flip; rolled back if the request fails.
    setEnabled(next);

    startTransition(async () => {
      try {
        const res = await fetch("/api/organization-settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ log_payloads: next }),
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as
            | { error?: string }
            | null;
          throw new Error(body?.error ?? "Failed to update setting.");
        }
        toast.success(
          next ? "Payload logging enabled." : "Payload logging disabled.",
        );
      } catch (err) {
        setEnabled(!next);
        toast.error(
          err instanceof Error ? err.message : "Failed to update setting.",
        );
      }
    });
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-black dark:text-zinc-50">
          Payload logging
        </span>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {enabled ? "Enabled" : "Disabled"} for this organization.
        </span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="Toggle request and response payload logging"
        disabled={isPending}
        onClick={handleToggle}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:cursor-not-allowed disabled:opacity-50",
          enabled
            ? "bg-zinc-900 dark:bg-zinc-50"
            : "bg-zinc-200 dark:bg-zinc-700",
        )}
      >
        <span
          className={cn(
            "inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform dark:bg-zinc-950",
            enabled ? "translate-x-5" : "translate-x-0.5",
          )}
        />
      </button>
    </div>
  );
}
