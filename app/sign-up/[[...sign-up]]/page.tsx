import { SignUp } from "@clerk/nextjs";

import { AuthShell } from "@/components/auth-shell";

export default function SignUpPage() {
  return (
    <AuthShell>
      <SignUp
        appearance={{
          elements: {
            rootBox: "mx-auto w-full max-w-[400px]",
            card: "axion-card shadow-lg shadow-brand-glow/15",
          },
        }}
      />
    </AuthShell>
  );
}
