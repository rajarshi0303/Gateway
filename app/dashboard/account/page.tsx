import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ImageIcon, Lock, Mail, TriangleAlert, UserRound } from "lucide-react";

import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { AccountNav, type AccountNavItem } from "./account-nav";
import { AccountOverview } from "./account-overview";
import { AccountSection } from "./account-section";
import { DeleteAccount } from "./delete-account";
import { EmailsSection, type EmailRow } from "./emails-section";
import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";
import { ProfileImageForm } from "./profile-image-form";

const NAV_ITEMS: AccountNavItem[] = [
  { id: "photo", label: "Profile photo" },
  { id: "profile", label: "Profile" },
  { id: "emails", label: "Email addresses" },
  { id: "password", label: "Password" },
  { id: "danger", label: "Danger zone" },
];

export default async function AccountPage() {
  await syncUser();
  await syncOrganization();

  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  const user = await currentUser();
  if (!user) redirect("/dashboard");

  const primaryEmailObj = user.emailAddresses.find(
    (e) => e.id === user.primaryEmailAddressId,
  );
  const primaryEmail = primaryEmailObj?.emailAddress ?? "";
  const emailVerified =
    primaryEmailObj?.verification?.status === "verified";

  const emails: EmailRow[] = user.emailAddresses.map((e) => ({
    emailAddressId: e.id,
    emailAddress: e.emailAddress,
    isPrimary: e.id === user.primaryEmailAddressId,
    isVerified: e.verification?.status === "verified",
  }));

  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
    user.username ||
    primaryEmail ||
    "User";

  const confirmTarget = user.username ?? primaryEmail;

  return (
    <DashboardPage>
      <DashboardPageHeader
        icon={UserRound}
        title="Account"
        description="Manage your profile, emails, and sign-in settings"
      />

      <DashboardPageBody>
        <DashboardPageFrame width="content">
          <AccountOverview
            imageUrl={user.imageUrl ?? null}
            displayName={displayName}
            username={user.username}
            primaryEmail={primaryEmail}
            emailVerified={emailVerified}
            passwordEnabled={user.passwordEnabled}
            memberSince={user.createdAt ?? null}
          />

          <div className="grid gap-6 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10">
            <AccountNav items={NAV_ITEMS} />

            <div className="flex min-w-0 flex-col gap-6">
              <AccountSection
                id="photo"
                icon={ImageIcon}
                title="Profile photo"
                description="Your avatar appears in the sidebar, team views, and activity logs."
              >
                <ProfileImageForm
                  imageUrl={user.imageUrl ?? null}
                  displayName={displayName}
                />
              </AccountSection>

              <AccountSection
                id="profile"
                icon={UserRound}
                title="Profile"
                description="Update the name and username teammates see across your workspace."
              >
                <ProfileForm
                  firstName={user.firstName ?? ""}
                  lastName={user.lastName ?? ""}
                  username={user.username ?? ""}
                />
              </AccountSection>

              <AccountSection
                id="emails"
                icon={Mail}
                title="Email addresses"
                description="Addresses linked to your account. Add or verify new emails from the account menu in the header."
              >
                <EmailsSection emails={emails} />
              </AccountSection>

              <AccountSection
                id="password"
                icon={Lock}
                title={user.passwordEnabled ? "Password" : "Set a password"}
                description={
                  user.passwordEnabled
                    ? "Change the password you use to sign in. Updates sign out all other sessions."
                    : "You sign in with a social provider today. Add a password to also sign in with email."
                }
              >
                <PasswordForm hasPassword={user.passwordEnabled} />
              </AccountSection>

              <AccountSection
                id="danger"
                icon={TriangleAlert}
                title="Danger zone"
                description="Irreversible actions. Proceed only if you fully understand the consequences."
                variant="danger"
              >
                <DeleteAccount expectedConfirm={confirmTarget} />
              </AccountSection>
            </div>
          </div>
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
