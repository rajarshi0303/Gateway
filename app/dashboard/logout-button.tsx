"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { signOut } from "../(auth)/actions";

export default function LogoutButton() {
  const [isPending, startTransition] = useTransition();

  return (
    <form
      action={() => startTransition(() => signOut())}
    >
      <Button type="submit" variant="outline" disabled={isPending}>
        {isPending ? "Signing out..." : "Sign out"}
      </Button>
    </form>
  );
}
