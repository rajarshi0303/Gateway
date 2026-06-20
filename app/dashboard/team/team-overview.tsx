import { Clock, ShieldCheck, Users } from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";

type TeamOverviewProps = {
  memberCount: number;
  adminCount: number;
  pendingCount: number;
};

export function TeamOverview({
  memberCount,
  adminCount,
  pendingCount,
}: TeamOverviewProps) {
  const memberLabel = memberCount === 1 ? "member" : "members";
  const adminLabel = adminCount === 1 ? "admin" : "admins";

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <StatCard
        size="compact"
        accent="indigo"
        label="Team size"
        value={String(memberCount)}
        icon={Users}
        hint={`${memberCount} ${memberLabel} with access to this workspace`}
      />
      <StatCard
        size="compact"
        accent="violet"
        label="Administrators"
        value={String(adminCount)}
        icon={ShieldCheck}
        hint={
          adminCount === 1
            ? "1 admin can manage keys, routing, and billing"
            : `${adminCount} ${adminLabel} with full org control`
        }
        delta={
          adminCount === 1
            ? { label: "Sole admin", tone: "neutral" }
            : undefined
        }
        status={adminCount === 1 ? "warning" : "ok"}
      />
      <StatCard
        size="compact"
        accent="amber"
        label="Pending invites"
        value={String(pendingCount)}
        icon={Clock}
        hint={
          pendingCount > 0
            ? "Invitations awaiting acceptance via email"
            : "No outstanding invitations"
        }
        delta={
          pendingCount > 0
            ? { label: "Awaiting", tone: "neutral" }
            : { label: "Clear", tone: "good" }
        }
      />
    </div>
  );
}
