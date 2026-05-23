import { currentUser } from "@clerk/nextjs/server";
import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { syncUser } from "@/lib/sync-user";

export default async function DashboardPage() {
  await syncUser();
  const user = await currentUser();

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
      <header className="flex items-center justify-between border-b border-zinc-200 px-8 py-4 dark:border-zinc-800">
        <Link
          href="/"
          className="text-lg font-semibold text-black dark:text-zinc-50"
        >
          Dashboard
        </Link>
        <UserButton />
      </header>
      <main className="flex flex-1 flex-col items-start gap-4 px-8 py-12">
        <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Welcome, {user?.firstName ?? user?.username ?? "friend"}
        </h1>
        <p className="max-w-md text-zinc-600 dark:text-zinc-400">
          This is your protected dashboard. Only signed-in users can see it.
        </p>
      </main>
    </div>
  );
}
