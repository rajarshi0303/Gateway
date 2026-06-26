import { SiteHeader } from "@/components/site-header";

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="docs-shell relative flex h-svh flex-col overflow-hidden bg-background font-sans">
      <div className="axion-grid pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative z-10 shrink-0">
        <SiteHeader variant="app" />
      </div>
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
