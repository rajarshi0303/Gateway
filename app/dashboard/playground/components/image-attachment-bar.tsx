"use client";

// Image-attachment UI fragments shared by the chat input area and the compare
// prompt box. Both surfaces consume the same `useImageAttachments` hook; these
// render the three duplicated pieces (staged thumbnails, the URL entry row, the
// attach/URL buttons). Each surface keeps its own surrounding layout, padding,
// and action buttons (Send / Run), so the fragments take a `className` for the
// outer wrapper and a `disabled` flag rather than owning the whole bar.

import { Link2 as LinkIcon, Paperclip, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Attachment } from "../types";

export function StagedThumbnails({
  attachments,
  onRemove,
  disabled = false,
  className,
}: {
  attachments: Attachment[];
  onRemove: (id: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  if (attachments.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {attachments.map((a) => (
        <div key={a.id} className="group relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={a.url}
            alt={a.name ?? "attachment"}
            className="size-16 rounded-md border border-border object-cover"
          />
          <button
            type="button"
            onClick={() => onRemove(a.id)}
            disabled={disabled}
            className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm hover:text-foreground disabled:opacity-40"
            aria-label="Remove attachment"
          >
            <X className="size-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ImageUrlRow({
  urlInput,
  setUrlInput,
  onAdd,
  disabled = false,
  className,
}: {
  urlInput: string;
  setUrlInput: (v: string) => void;
  onAdd: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Input
        value={urlInput}
        onChange={(e) => setUrlInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onAdd();
          }
        }}
        placeholder="https://example.com/image.png"
        className="h-8 text-xs"
        disabled={disabled}
      />
      <Button size="sm" variant="outline" onClick={onAdd} disabled={disabled}>
        Add
      </Button>
    </div>
  );
}

export function ImageButtons({
  fileInputRef,
  onFiles,
  onToggleUrl,
  disabled = false,
}: {
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFiles: (files: FileList) => void;
  onToggleUrl: () => void;
  disabled?: boolean;
}) {
  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <Button
        variant="ghost"
        size="icon"
        className="size-7"
        onClick={() => fileInputRef.current?.click()}
        disabled={disabled}
        aria-label="Attach image"
      >
        <Paperclip className="size-3.5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-7"
        onClick={onToggleUrl}
        disabled={disabled}
        aria-label="Add image URL"
      >
        <LinkIcon className="size-3.5" />
      </Button>
    </>
  );
}
