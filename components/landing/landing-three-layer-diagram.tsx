import { AxionLogoImage } from "@/components/axion-logo";
import { cn } from "@/lib/utils";

const LAYERS = [
  { label: "AI Providers", sub: "Choose the model" },
  { label: "Smart Memory", sub: "Inject context" },
  { label: "MCP Tools", sub: "Orchestrate actions" },
] as const;

export function LandingThreeLayerDiagram({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative mx-auto max-w-lg rounded-2xl border border-border/60 bg-card/60 p-6 backdrop-blur-sm sm:p-8",
        className,
      )}
      aria-hidden
    >
      <div className="flex flex-col items-center gap-3">
        <div className="rounded-lg border border-border/60 bg-muted/30 px-4 py-2 text-sm font-medium text-foreground">
          Your App
        </div>
        <div className="h-6 w-px bg-linear-to-b from-border to-brand/50" />
        <div className="relative flex size-14 items-center justify-center rounded-xl border border-brand-border/50 bg-brand-subtle/30 shadow-[0_0_24px_-8px_var(--brand-glow)]">
          <AxionLogoImage size={32} />
        </div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
          Axion
        </p>
      </div>

      <div className="relative mt-4 flex justify-center">
        <div className="absolute top-0 h-px w-[calc(100%-2rem)] max-w-xs bg-border/60" />
        <div className="grid w-full max-w-md grid-cols-3 gap-2 pt-4">
          {LAYERS.map((layer) => (
            <div key={layer.label} className="flex flex-col items-center gap-1.5">
              <div className="h-4 w-px bg-border/60" />
              <div className="w-full rounded-lg border border-border/50 bg-background/70 px-2 py-2.5 text-center">
                <p className="text-[11px] font-semibold leading-tight text-foreground">
                  {layer.label}
                </p>
                <p className="mt-0.5 text-[9px] leading-snug text-muted-foreground">
                  {layer.sub}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-5 text-center text-[11px] leading-relaxed text-muted-foreground">
        Your app focuses on the product. Axion provides the brain, memory, and
        hands.
      </p>
    </div>
  );
}
