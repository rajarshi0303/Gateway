import { SiteHeader } from "@/components/site-header";

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="docs-shell flex min-h-screen flex-col bg-background font-sans">
      <SiteHeader variant="app" />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
