import { auth, clerkClient } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { InviteForm } from "./invite-form";
import { MembersTable, type MemberRow } from "./members-table";
import {
  PendingInvitations,
  type InvitationRow,
} from "./pending-invitations";

type ClerkSystemRole = "org:admin" | "org:member";

function toUiRole(clerkRole: string | null | undefined): "admin" | "member" {
  return clerkRole === "org:admin" ? "admin" : "member";
}

export default async function TeamPage() {
  await syncUser();
  await syncOrganization();

  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const client = await clerkClient();

  const [memberships, invitations] = await Promise.all([
    client.organizations.getOrganizationMembershipList({
      organizationId: orgId,
      limit: 500,
    }),
    client.organizations.getOrganizationInvitationList({
      organizationId: orgId,
      status: ["pending"],
      limit: 100,
    }),
  ]);

  const members: MemberRow[] = memberships.data.map((m) => ({
    membershipId: m.id,
    userId: m.publicUserData?.userId ?? "",
    email: m.publicUserData?.identifier ?? "(unknown)",
    firstName: m.publicUserData?.firstName ?? null,
    lastName: m.publicUserData?.lastName ?? null,
    imageUrl: m.publicUserData?.imageUrl ?? null,
    role: toUiRole(m.role as ClerkSystemRole),
    joinedAt: m.createdAt,
  }));

  const pending: InvitationRow[] = invitations.data.map((i) => ({
    invitationId: i.id,
    email: i.emailAddress,
    role: toUiRole(i.role as ClerkSystemRole),
    createdAt: i.createdAt,
    expiresAt: typeof i.expiresAt === "number" ? i.expiresAt : null,
  }));

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
      <header className="flex items-center justify-between border-b border-zinc-200 px-8 py-4 dark:border-zinc-800">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            ← Dashboard
          </Link>
          <span className="text-lg font-semibold text-black dark:text-zinc-50">
            Team
          </span>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-8 py-12">
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
              Invite a user
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Send an email invitation to join your organization.
            </p>
          </div>
          <InviteForm />
        </section>

        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
              Pending invitations
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Invitations that have been sent but not yet accepted.
            </p>
          </div>
          <PendingInvitations invitations={pending} />
        </section>

        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
              Members
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              People who have access to this organization.
            </p>
          </div>
          <MembersTable members={members} currentUserId={userId} />
        </section>
      </main>
    </div>
  );
}
