import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth-shell";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SearchParams = Promise<{
  __clerk_ticket?: string;
  __clerk_status?: string;
}>;

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const ticket = params.__clerk_ticket;
  const status = params.__clerk_status;

  if (status === "complete") {
    redirect("/dashboard");
  }

  if (ticket && status === "sign_up") {
    redirect(
      `/sign-up?__clerk_ticket=${encodeURIComponent(ticket)}&redirect_url=${encodeURIComponent("/dashboard")}`,
    );
  }

  if (ticket && status === "sign_in") {
    redirect(
      `/sign-in?__clerk_ticket=${encodeURIComponent(ticket)}&redirect_url=${encodeURIComponent("/dashboard")}`,
    );
  }

  return (
    <AuthShell>
      <div className="axion-card w-full max-w-md rounded-xl border border-border/60 bg-card/90 p-8 text-center shadow-lg shadow-brand-glow/15 backdrop-blur-sm">
        <div className="mx-auto mb-4 flex size-10 items-center justify-center rounded-xl border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
          !
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Invalid or expired invitation
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          This invitation link is missing required information or is no longer
          valid. Ask the admin who invited you to send a new one.
        </p>
        <Link
          href="/sign-in"
          className={cn(buttonVariants(), "mt-6 inline-flex rounded-full px-6")}
        >
          Go to sign in
        </Link>
      </div>
    </AuthShell>
  );
}
