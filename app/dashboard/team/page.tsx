import { auth, clerkClient } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Mail, UserPlus, Users } from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { InviteForm } from "./invite-form";
import { MembersTable, type MemberRow } from "./members-table";
import {
  PendingInvitations,
  type InvitationRow,
} from "./pending-invitations";
import { TeamOverview } from "./team-overview";
import { TeamRolesPanel } from "./team-roles-panel";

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

  const adminCount = members.filter((m) => m.role === "admin").length;
  const memberLabel = members.length === 1 ? "member" : "members";

  return (
    <main className="flex w-full flex-1 flex-col">
      <DashboardPageHeader
        icon={Users}
        title="Team"
        description="Invite teammates, manage roles, and control workspace access"
        badge={
          pending.length > 0
            ? {
                label: `${members.length} ${memberLabel} · ${pending.length} pending`,
              }
            : { label: `${members.length} ${memberLabel}` }
        }
      />

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
        <TeamOverview
          memberCount={members.length}
          adminCount={adminCount}
          pendingCount={pending.length}
        />

        {/* ── Invite a user ── */}
        <section className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
          <div className="flex items-start gap-3 border-b border-border/60 bg-linear-to-r from-brand-subtle/30 via-transparent to-transparent px-6 py-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
              <UserPlus className="size-4" />
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                Invite a teammate
              </h2>
              <p className="text-sm text-muted-foreground">
                Send a secure email invitation. They&apos;ll join your
                organization after accepting.
              </p>
            </div>
          </div>
          <div className="px-6 py-5">
            <InviteForm />
          </div>
        </section>

        {/* ── Members ── */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5 px-1">
            <Users className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Members
            </h2>
            <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {members.length}
            </span>
          </div>
          <MembersTable members={members} currentUserId={userId} />
        </section>

        {/* ── Pending invitations ── */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5 px-1">
            <Mail className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Pending invitations
            </h2>
            {pending.length > 0 ? (
              <span className="rounded-full border border-amber-200/70 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-400">
                {pending.length}
              </span>
            ) : null}
          </div>
          <PendingInvitations invitations={pending} />
        </section>

        <TeamRolesPanel />
      </div>
    </main>
  );
}
