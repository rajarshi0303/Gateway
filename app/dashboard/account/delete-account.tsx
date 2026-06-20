"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useClerk } from "@clerk/nextjs";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    <div className="flex flex-col gap-4 rounded-lg border border-destructive/20 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-destructive/25 bg-destructive/10">
          <AlertTriangle className="size-4 text-destructive" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">
            Permanently delete this account
          </p>
          <p className="mt-0.5 max-w-md text-sm leading-relaxed text-muted-foreground">
            This removes your sign-in, profile, and user record. Organizations
            you own must be transferred or deleted first. This cannot be
            undone.
          </p>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="destructive" className="shrink-0">
            Delete account
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-4" />
              Delete your account?
            </DialogTitle>
            <DialogDescription>
              Type{" "}
              <span className="font-semibold text-foreground">
                {expectedConfirm}
              </span>{" "}
              to confirm. All personal data will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <Input
            type="text"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={expectedConfirm}
            autoComplete="off"
            aria-invalid={confirm.length > 0 && !canSubmit}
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
