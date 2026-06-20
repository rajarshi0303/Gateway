import { CircleHelp, ListChecks, Sparkles } from "lucide-react";

export type FeatureGuide = {
  what: string;
  does: string[];
  how: string[];
};

function GuideBlock({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Sparkles;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-border/60 bg-card/70 p-5 shadow-sm backdrop-blur-sm transition-shadow hover:shadow-md">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-border/50 to-transparent"
        aria-hidden
      />
      <div className="flex items-center gap-3">
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-subtle text-brand-strong ring-1 ring-brand-border/30">
          <Icon className="size-4" aria-hidden />
        </span>
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          {label}
        </h2>
      </div>
      <div className="mt-3 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
    </div>
  );
}

export function FeatureOverview({ what, does, how }: FeatureGuide) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
        Overview
      </p>
      <GuideBlock icon={CircleHelp} label="What it is">
        <p>{what}</p>
      </GuideBlock>
      <GuideBlock icon={Sparkles} label="What it does">
        <ul className="ml-4 list-disc space-y-2 marker:text-brand/80">
          {does.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </GuideBlock>
      <GuideBlock icon={ListChecks} label="How to use it">
        <ol className="ml-4 list-decimal space-y-2 marker:font-medium marker:text-brand/70">
          {how.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      </GuideBlock>
    </div>
  );
}
