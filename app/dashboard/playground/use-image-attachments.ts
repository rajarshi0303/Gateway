"use client";

// Owns staged image-attachment state + ingest handlers (file upload, URL,
// paste) shared by the chat client and the compare client. Extracted verbatim
// from the chat client so both surfaces share one validated source of truth
// for vision input. Validation/limits come from playground-helpers.

import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  ALLOWED_IMAGE_TYPES,
  fileToDataUrl,
  MAX_ATTACHMENTS,
  MAX_IMAGE_BYTES,
} from "./playground-helpers";
import type { Attachment } from "./types";

export type ImageAttachments = {
  attachments: Attachment[];
  setAttachments: React.Dispatch<React.SetStateAction<Attachment[]>>;
  urlInput: string;
  setUrlInput: (v: string) => void;
  showUrlInput: boolean;
  setShowUrlInput: React.Dispatch<React.SetStateAction<boolean>>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  addFiles: (files: FileList | File[]) => Promise<void>;
  addUrlAttachment: () => void;
  removeAttachment: (id: string) => void;
  handlePaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  clearAttachments: () => void;
};

export function useImageAttachments(): ImageAttachments {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentIdRef = useRef(0);

  // Drop staged attachments and hide the URL input — used when image support is
  // no longer available (avoids setState-in-effect).
  function clearAttachments() {
    setAttachments([]);
    setShowUrlInput(false);
  }

  // Read, validate, and stage image files as base64 data URLs.
  async function addFiles(files: FileList | File[]) {
    const accepted: Attachment[] = [];
    for (const file of Array.from(files)) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        toast.error(`Unsupported file: ${file.name || file.type}. Use PNG, JPEG, WebP, or GIF.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name} is too large (max 10MB).`);
        continue;
      }
      try {
        const url = await fileToDataUrl(file);
        accepted.push({ id: String(attachmentIdRef.current++), url, name: file.name, kind: "file" });
      } catch {
        toast.error(`Failed to read ${file.name}.`);
      }
    }
    if (accepted.length === 0) return;
    setAttachments((prev) => {
      const room = MAX_ATTACHMENTS - prev.length;
      if (room <= 0) {
        toast.error(`You can attach at most ${MAX_ATTACHMENTS} images.`);
        return prev;
      }
      if (accepted.length > room) {
        toast.error(`Only ${room} more image${room === 1 ? "" : "s"} can be attached.`);
      }
      return [...prev, ...accepted.slice(0, room)];
    });
  }

  function addUrlAttachment() {
    const url = urlInput.trim();
    if (!/^https?:\/\//i.test(url)) {
      toast.error("Enter a valid http(s) image URL.");
      return;
    }
    setAttachments((prev) => {
      if (prev.length >= MAX_ATTACHMENTS) {
        toast.error(`You can attach at most ${MAX_ATTACHMENTS} images.`);
        return prev;
      }
      return [...prev, { id: String(attachmentIdRef.current++), url, kind: "url" }];
    });
    setUrlInput("");
    setShowUrlInput(false);
  }

  function removeAttachment(id: string) {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }

  function handlePaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
    if (files.length > 0) {
      e.preventDefault();
      void addFiles(files);
    }
  }

  return {
    attachments,
    setAttachments,
    urlInput,
    setUrlInput,
    showUrlInput,
    setShowUrlInput,
    fileInputRef,
    addFiles,
    addUrlAttachment,
    removeAttachment,
    handlePaste,
    clearAttachments,
  };
}
