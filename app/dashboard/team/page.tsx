import { auth, clerkClient } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Mail, UserPlus, Users } from "lucide-react";

import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { DashboardSurface } from "@/components/dashboard/surface";
import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { InviteForm } from "./invite-form";
import { MembersTable, type MemberRow } from "./members-table";
import {
  PendingInvitations,
  type InvitationRow,
} from "./pending-invitations";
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

  return (
    <DashboardPage>
      <DashboardPageHeader
        icon={Users}
        title="Team"
        description="Invite teammates and manage organization membership"
        badge={
          pending.length > 0
            ? { label: `${members.length} members · ${pending.length} pending` }
            : { label: `${members.length} members` }
        }
      />

      <DashboardPageBody>
        <DashboardPageFrame width="content">
          <DashboardSurface className="overflow-hidden">
            <div className="flex items-start gap-3 border-b border-border/40 bg-linear-to-r from-brand-subtle/20 via-transparent to-transparent px-6 py-5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-brand-border/50 bg-brand-subtle/50 text-brand-strong dark:text-brand">
                <UserPlus className="size-4" />
              </div>
              <div className="flex flex-col gap-0.5">
                <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                  Invite a teammate
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Send a secure email invitation. They&apos;ll join your
                  organization after accepting.
                </p>
              </div>
            </div>
            <div className="px-6 py-5">
              <InviteForm />
            </div>
          </DashboardSurface>

          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5 px-0.5">
              <Users className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                Members
              </h2>
              <span className="rounded-full border border-border/60 bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {members.length}
              </span>
            </div>
            <MembersTable members={members} currentUserId={userId} />
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5 px-0.5">
              <Mail className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                Pending invitations
              </h2>
              {pending.length > 0 ? (
                <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  {pending.length}
                </span>
              ) : null}
            </div>
            <PendingInvitations invitations={pending} />
          </section>

          <TeamRolesPanel />
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
