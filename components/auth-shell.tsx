import Link from "next/link";

type AuthShellProps = {
  children: React.ReactNode;
  title?: string;
  description?: string;
  footer?: React.ReactNode;
};

export function AuthShell({
  children,
  title,
  description,
  footer,
}: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-linear-to-br from-background via-brand-subtle/15 to-background font-sans">
      <div className="pointer-events-none absolute -top-40 -right-40 h-[480px] w-[480px] rounded-full bg-brand/12 blur-3xl dark:bg-brand/8" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-[480px] w-[480px] rounded-full bg-primary/10 blur-3xl dark:bg-primary/6" />
      <div className="axion-grid pointer-events-none absolute inset-0 opacity-75" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,oklch(0.16_0.02_250/3%)_100%)] dark:bg-[radial-gradient(ellipse_at_center,transparent_40%,oklch(0_0_0/40%)_100%)]" />

      <header className="relative z-10 px-6 py-5 sm:px-10">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-foreground"
        >
          Ax<span className="text-brand-strong">ion</span>
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-8">
        {title || description ? (
          <div className="mb-6 max-w-md text-center">
            {title ? (
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {title}
              </h1>
            ) : null}
            {description ? (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
        ) : null}
        {children}
      </main>

      <footer className="relative z-10 px-6 py-6 text-center text-xs text-muted-foreground">
        {footer ?? (
          <>
            &copy; {new Date().getFullYear()}{" "}
            <span className="font-medium text-brand-strong">Axion</span>
          </>
        )}
      </footer>
    </div>
  );
}
