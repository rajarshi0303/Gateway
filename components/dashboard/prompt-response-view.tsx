import { cn } from "@/lib/utils";
import type { PayloadTurn } from "@/lib/request-log-payload-content";

const ROLE_LABELS: Record<string, string> = {
  system: "System",
  user: "User",
  assistant: "Assistant",
  tool: "Tool",
  prompt: "Prompt",
};

function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role.charAt(0).toUpperCase() + role.slice(1);
}

function roleTone(role: string): string {
  switch (role) {
    case "system":
      return "border-violet-200/80 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300";
    case "user":
      return "border-brand-border/70 bg-brand-subtle/60 text-foreground";
    case "assistant":
      return "border-border/70 bg-background text-foreground";
    case "tool":
      return "border-amber-200/80 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200";
    default:
      return "border-border/70 bg-muted/30 text-foreground";
  }
}

export function PromptTurnsView({ turns }: { turns: PayloadTurn[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {turns.map((turn, index) => (
        <div
          key={`${turn.role}-${index}`}
          className={cn(
            "overflow-hidden rounded-lg border px-3.5 py-3 text-sm shadow-sm",
            roleTone(turn.role),
          )}
        >
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {roleLabel(turn.role)}
          </div>
          <pre className="wrap-break-word whitespace-pre-wrap font-sans leading-relaxed">
            {turn.content}
          </pre>
        </div>
      ))}
    </div>
  );
}

export function ResponseTextView({ text }: { text: string }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border/70 bg-background px-3.5 py-3 text-sm shadow-sm">
      <pre className="wrap-break-word whitespace-pre-wrap font-sans leading-relaxed text-foreground">
        {text}
      </pre>
    </div>
  );
}

export function PayloadExtractFallback({
  label,
  rawAvailable = false,
}: {
  label: "prompt" | "response";
  rawAvailable?: boolean;
}) {
  return (
    <div className="rounded-lg border border-dashed border-border/60 bg-muted/20 px-4 py-5 text-center">
      <p className="text-sm text-muted-foreground">
        Could not extract {label === "prompt" ? "a prompt" : "a response"} from this
        payload.
      </p>
      <p className="mt-1 text-xs text-muted-foreground/60">
        {rawAvailable
          ? "Turn on the Raw toggle to view the full JSON payload."
          : "View the full request and response in Request Logs."}
      </p>
    </div>
  );
}
