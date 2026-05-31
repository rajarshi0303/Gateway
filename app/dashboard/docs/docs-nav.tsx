"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const ITEMS: Array<{ id: string; label: string }> = [
  { id: "quickstart", label: "Quickstart" },
  { id: "setup", label: "Setup" },
  { id: "install", label: "Install the SDK" },
  { id: "configure", label: "Configure your client" },
  { id: "first-chat", label: "First chat completion" },
  { id: "streaming", label: "Streaming" },
  { id: "providers", label: "OpenAI & Anthropic" },
  { id: "reliability", label: "Reliability & timeouts" },
  { id: "metadata", label: "Tagging requests" },
  { id: "log-fields", label: "Request log fields" },
  { id: "payload-logging", label: "Payload logging" },
  { id: "request-id", label: "Request id & rate limits" },
  { id: "vision", label: "Vision" },
  { id: "tools", label: "Tool calling" },
  { id: "structured", label: "Structured outputs" },
  { id: "responses", label: "Responses API" },
  { id: "models", label: "List models" },
  { id: "endpoints", label: "Endpoints" },
  { id: "errors", label: "Errors" },
  { id: "best-practices", label: "Best practices" },
];

export function DocsNav() {
  const [active, setActive] = useState<string>(ITEMS[0].id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        // Pick the topmost section currently in the active band.
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      // Active band sits just below the dashboard header; a section counts
      // as "current" once its top passes that line until the next does.
      { rootMargin: "-80px 0px -65% 0px", threshold: 0 }
    );

    const nodes = ITEMS.map(({ id }) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null
    );
    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label="On this page" className="flex flex-col">
      <p className="mb-3 font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        On this page
      </p>
      <ul className="flex flex-col gap-0.5 border-l border-zinc-200 dark:border-zinc-800">
        {ITEMS.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={active === item.id ? "true" : undefined}
              className={cn(
                "-ml-px block border-l border-transparent py-1 pl-4 text-xs transition-colors",
                active === item.id
                  ? "border-black font-medium text-black dark:border-zinc-50 dark:text-zinc-50"
                  : "text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
              )}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
