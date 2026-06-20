"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CodeBlock({
  code,
  language,
}: {
  code: string;
  language?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard write can fail in some environments; ignore.
    }
  }

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border shadow-sm",
        "border-zinc-800/80 bg-[#0d1117] dark:border-zinc-700/80",
      )}
    >
      {language ? (
        <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.03] px-4 py-2.5">
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            {language}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={copy}
            className="h-7 gap-1.5 text-xs text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
          >
            {copied ? (
              <>
                <Check className="size-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="size-3.5" />
                Copy
              </>
            )}
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={copy}
          className="absolute right-2 top-2 z-10 h-7 gap-1.5 text-xs text-zinc-400 opacity-0 transition-opacity hover:bg-white/10 hover:text-zinc-100 group-hover:opacity-100"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-emerald-400" />
              Copied
            </>
          ) : (
            <>
              <Copy className="size-3.5" />
              Copy
            </>
          )}
        </Button>
      )}
      <pre className="overflow-x-auto px-4 py-4 text-[13px] leading-relaxed">
        <code className="font-mono text-zinc-100">{code}</code>
      </pre>
    </div>
  );
}
