"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      formRef.current?.reset();
      setPreview(null);
      setFileName(null);
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  const shownImage = preview ?? imageUrl;

  function handleFile(file: File | undefined) {
    if (!file) {
      setPreview(null);
      setFileName(null);
      return;
    }
    setPreview(URL.createObjectURL(file));
    setFileName(file.name);
  }

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="relative mx-auto shrink-0 sm:mx-0">
          <div className="absolute -inset-1 rounded-full bg-linear-to-br from-brand-border/50 to-transparent blur-sm" />
          <div className="relative flex size-24 items-center justify-center overflow-hidden rounded-full border-2 border-background bg-brand-subtle ring-2 ring-brand-border/30">
            {shownImage ? (
              <Image
                src={shownImage}
                alt={displayName}
                width={96}
                height={96}
                className="size-24 object-cover"
                unoptimized
              />
            ) : (
              <span className="text-2xl font-semibold text-brand-strong">
                {initials(displayName)}
              </span>
            )}
          </div>
        </div>

        <div
          className={cn(
            "flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed px-5 py-8 text-center transition-colors sm:items-start sm:text-left",
            dragOver
              ? "border-brand-border bg-brand-subtle/50"
              : "border-border/70 bg-muted/20 hover:border-border hover:bg-muted/30",
          )}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file && inputRef.current) {
              const dt = new DataTransfer();
              dt.items.add(file);
              inputRef.current.files = dt.files;
              handleFile(file);
            }
          }}
        >
          <div className="flex size-10 items-center justify-center rounded-xl border border-border/60 bg-background shadow-sm">
            <ImagePlus className="size-4 text-muted-foreground" />
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">
            Upload a new photo
          </p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            Drag and drop an image here, or choose a file. PNG, JPG, or GIF up
            to 10&nbsp;MB.
          </p>

          <input
            ref={inputRef}
            id="profile-image-input"
            name="image"
            type="file"
            accept="image/*"
            required
            className="sr-only"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              <Upload className="size-3.5" />
              Choose image
            </Button>
            {fileName ? (
              <span className="truncate text-xs text-muted-foreground">
                {fileName}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex justify-end border-t border-border/60 pt-4">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Uploading…" : "Save photo"}
        </Button>
      </div>
    </form>
  );
}
