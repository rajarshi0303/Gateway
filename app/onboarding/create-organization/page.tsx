import { CreateOrganization } from "@clerk/nextjs";

import { AuthShell } from "@/components/auth-shell";

export default function CreateOrganizationPage() {
  return (
    <AuthShell
      title="Create your organization"
      description="Set up a workspace to continue. You'll be the admin."
    >
      <CreateOrganization
        afterCreateOrganizationUrl="/dashboard"
        skipInvitationScreen
        appearance={{
          elements: {
            rootBox: "mx-auto w-full max-w-md",
            card: "axion-card shadow-lg shadow-brand-glow/15",
          },
        }}
      />
    </AuthShell>
  );
}
