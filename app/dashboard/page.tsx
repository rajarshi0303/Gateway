import { auth, currentUser } from "@clerk/nextjs/server";
import { SignOutButton } from "@clerk/nextjs";
import Link from "next/link";
import { syncUser } from "@/lib/sync-user";
import { syncOrganization } from "@/lib/sync-organization";

export default async function DashboardPage() {
  await syncUser();
  const membership = await syncOrganization();
  const { orgRole } = await auth();
  const user = await currentUser();

  const role = orgRole === "org:admin" ? "admin" : "member";

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
      <header className="flex items-center justify-between border-b border-zinc-200 px-8 py-4 dark:border-zinc-800">
        <Link
          href="/"
          className="text-lg font-semibold text-black dark:text-zinc-50"
        >
          Dashboard
        </Link>
        <div className="flex items-center gap-4">
          {role === "admin" && (
            <Link
              href="/dashboard/team"
              className="text-sm font-medium text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              Team
            </Link>
          )}
          <Link
            href="/dashboard/account"
            className="text-sm font-medium text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            Account
          </Link>
          <SignOutButton redirectUrl="/">
            <button className="text-sm font-medium text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50">
              Logout
            </button>
          </SignOutButton>
        </div>
      </header>
      <main className="flex flex-1 flex-col items-start gap-4 px-8 py-12">
        <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Welcome, {user?.firstName ?? user?.username ?? "friend"}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Active organization:{" "}
          <span className="font-medium text-black dark:text-zinc-50">
            {membership?.org_name ?? "—"}
          </span>{" "}
          · Role:{" "}
          <span className="font-medium text-black dark:text-zinc-50">
            {role}
          </span>
        </p>
        <p className="max-w-md text-zinc-600 dark:text-zinc-400">
          This is your protected dashboard. Only signed-in users with an
          organization can see it.
        </p>
      </main>
    </div>
  );
}
