import Link from "next/link";
import { redirect } from "next/navigation";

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-6 py-12 font-sans dark:bg-black">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-lg border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-950">
        <h1 className="text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Invalid or expired invitation
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          This invitation link is missing required information or is no longer
          valid. Ask the admin who invited you to send a new one.
        </p>
        <Link
          href="/sign-in"
          className="text-sm font-medium text-black underline dark:text-zinc-50"
        >
          Go to sign in
        </Link>
      </div>
    </div>
  );
}
