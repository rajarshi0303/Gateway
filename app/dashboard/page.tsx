import { auth, currentUser } from "@clerk/nextjs/server";
import { syncUser } from "@/lib/sync-user";
import { syncOrganization } from "@/lib/sync-organization";

export default async function DashboardPage() {
  await syncUser();
  const membership = await syncOrganization();
  const { orgRole } = await auth();
  const user = await currentUser();

  const role = orgRole === "org:admin" ? "admin" : "member";

  return (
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
  );
}
