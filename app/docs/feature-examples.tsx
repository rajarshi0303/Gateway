import { Code2, Play } from "lucide-react";
import { CodeBlock } from "@/components/code-block";
import type { FeatureExample } from "./doc-examples";

function ExampleStep({
  icon: Icon,
  title,
  description,
  code,
  language,
}: {
  icon: typeof Code2;
  title: string;
  description: string;
  code: string;
  language: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-subtle/80 text-brand-strong ring-1 ring-brand-border/25">
          <Icon className="size-3.5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      <CodeBlock language={language} code={code} />
    </div>
  );
}

export function FeatureExamples({ setup, usage }: FeatureExample) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-b from-muted/30 to-card/50 p-5 shadow-sm sm:p-6">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/40 to-transparent"
        aria-hidden
      />
      <div className="mb-5 flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-lg bg-brand-subtle text-brand-strong">
          <Code2 className="size-3.5" aria-hidden />
        </span>
        <p className="text-sm font-semibold text-foreground">Examples</p>
      </div>
      <div className="flex flex-col gap-8">
        {setup ? (
          <ExampleStep
            icon={Code2}
            title={setup.title ?? "Setup"}
            description={setup.description}
            code={setup.code}
            language={setup.language}
          />
        ) : null}
        <ExampleStep
          icon={Play}
          title={usage.title ?? "Usage"}
          description={usage.description}
          code={usage.code}
          language={usage.language}
        />
      </div>
    </div>
  );
}
