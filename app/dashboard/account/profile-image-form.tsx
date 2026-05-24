"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateProfileImage } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

type Props = {
  imageUrl: string | null;
  displayName: string;
};

function initials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return (first + last).toUpperCase() || "?";
}

export function ProfileImageForm({ imageUrl, displayName }: Props) {
  const [state, formAction, isPending] = useActionState<ActionState, FormData>(
    updateProfileImage,
    INITIAL_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      formRef.current?.reset();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  const shownImage = preview ?? imageUrl;

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-col gap-4 sm:flex-row sm:items-center"
    >
      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
        {shownImage ? (
          <Image
            src={shownImage}
            alt={displayName}
            width={80}
            height={80}
            className="h-20 w-20 object-cover"
            unoptimized
          />
        ) : (
          <span className="text-lg font-semibold text-zinc-600 dark:text-zinc-300">
            {initials(displayName)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <input
          id="profile-image-input"
          name="image"
          type="file"
          accept="image/*"
          required
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setPreview(URL.createObjectURL(file));
            } else {
              setPreview(null);
            }
          }}
          className="block w-full text-sm text-zinc-700 file:mr-3 file:h-9 file:cursor-pointer file:rounded-md file:border file:border-zinc-200 file:bg-white file:px-3 file:text-sm file:font-medium file:text-black hover:file:bg-zinc-50 dark:text-zinc-300 dark:file:border-zinc-800 dark:file:bg-zinc-950 dark:file:text-zinc-50 dark:hover:file:bg-zinc-900"
        />
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          PNG, JPG or GIF, up to 10&nbsp;MB.
        </p>
        <div>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Uploading…" : "Upload image"}
          </Button>
        </div>
      </div>
    </form>
  );
}
