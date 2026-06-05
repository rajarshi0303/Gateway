"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useClerk } from "@clerk/nextjs";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteAccount } from "./actions";
import { INITIAL_STATE } from "./action-state";

type Props = {
  expectedConfirm: string;
};

export function DeleteAccount({ expectedConfirm }: Props) {
  const router = useRouter();
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [isPending, startTransition] = useTransition();

  const canSubmit = confirm.trim() === expectedConfirm && !isPending;

  function handleConfirm() {
    if (!canSubmit) return;
    const formData = new FormData();
    formData.set("confirm", confirm.trim());
    startTransition(async () => {
      const result = await deleteAccount(INITIAL_STATE, formData);
      if (result.success) {
        toast.success(result.success);
        setOpen(false);
        try {
          await signOut({ redirectUrl: result.redirectTo ?? "/" });
        } catch {
          router.push(result.redirectTo ?? "/");
        }
      } else if (result.error) {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">
            Permanently delete this account
          </p>
          <p className="text-sm text-muted-foreground">
            This removes your sign-in, profile and Supabase user record. It can&apos;t be undone.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive">Delete account</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete your account?</DialogTitle>
              <DialogDescription>
                Type <span className="font-semibold">{expectedConfirm}</span> to
                confirm. Organizations you own must be transferred or deleted
                first.
              </DialogDescription>
            </DialogHeader>
            <input
              type="text"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={expectedConfirm}
              autoComplete="off"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-ring"
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleConfirm}
                disabled={!canSubmit}
              >
                {isPending ? "Deleting…" : "Delete account"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
    </div>
  );
}
