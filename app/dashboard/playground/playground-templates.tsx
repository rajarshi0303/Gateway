"use client";

import { useState, useTransition, type Dispatch, type SetStateAction } from "react";
import { toast } from "sonner";
import { BookMarked, Plus, RotateCcw, Save, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PlaygroundSettings } from "@/lib/validations/prompt-templates";
import { createTemplate, deleteTemplate, updateTemplate } from "./template-actions";
import type { PromptTemplate } from "./template-state";

type Props = {
  templates: PromptTemplate[];
  setTemplates: Dispatch<SetStateAction<PromptTemplate[]>>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  currentSettings: PlaygroundSettings;
  onApply: (settings: PlaygroundSettings) => void;
  onReset: () => void;
};

export function PlaygroundTemplates({
  templates,
  setTemplates,
  selectedId,
  onSelect,
  currentSettings,
  onApply,
  onReset,
}: Props) {
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const selected = templates.find((t) => t.id === selectedId) ?? null;

  function handleSelect(id: string) {
    const template = templates.find((t) => t.id === id);
    if (!template) return;
    onApply(template.settings);
    onSelect(id);
  }

  function handleSave() {
    startTransition(async () => {
      const result = await createTemplate(name, currentSettings);
      if (result.ok) {
        setTemplates((prev) => [result.template, ...prev]);
        onSelect(result.template.id);
        setSaveOpen(false);
        setName("");
        toast.success("Template saved.");
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleUpdate() {
    if (!selected) return;
    startTransition(async () => {
      const result = await updateTemplate(selected.id, selected.name, currentSettings);
      if (result.ok) {
        const updated = result.template;
        setTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        toast.success("Template updated.");
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleDelete() {
    if (!selected) return;
    startTransition(async () => {
      const result = await deleteTemplate(selected.id);
      if (result.ok) {
        const removedId = selected.id;
        setTemplates((prev) => prev.filter((t) => t.id !== removedId));
        onSelect(null);
        setDeleteOpen(false);
        toast.success("Template deleted.");
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <BookMarked className="size-3.5" />
        Templates
      </label>

      <Select value={selected?.id ?? ""} onValueChange={handleSelect}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Load a template…" />
        </SelectTrigger>
        <SelectContent>
          {templates.length === 0 ? (
            <div className="px-2 py-1.5 text-xs text-muted-foreground">
              No saved templates yet.
            </div>
          ) : (
            templates.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                {t.name}
              </SelectItem>
            ))
          )}
        </SelectContent>
      </Select>

      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => {
            setName("");
            setSaveOpen(true);
          }}
        >
          <Plus className="size-3.5" />
          Save new
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={!selected || isPending}
          onClick={handleUpdate}
        >
          <Save className="size-3.5" />
          Update
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0"
          aria-label="Reset settings to defaults"
          title="Reset settings to defaults"
          disabled={isPending}
          onClick={onReset}
        >
          <RotateCcw className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0"
          aria-label="Delete template"
          disabled={!selected || isPending}
          onClick={() => setDeleteOpen(true)}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>

      {/* Save-as-new dialog */}
      <Dialog
        open={saveOpen}
        onOpenChange={(next) => {
          if (isPending) return;
          setSaveOpen(next);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save template</DialogTitle>
            <DialogDescription>
              Save the current model, system prompt, and parameters as a reusable
              template.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSave();
            }}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor="template-name" className="text-sm font-medium text-foreground">
                Name
              </label>
              <input
                id="template-name"
                type="text"
                required
                maxLength={64}
                autoComplete="off"
                autoFocus
                placeholder="e.g. JSON extractor"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSaveOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending || name.trim().length === 0}>
                {isPending ? "Saving…" : "Save template"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={deleteOpen}
        onOpenChange={(next) => {
          if (isPending) return;
          setDeleteOpen(next);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete template</DialogTitle>
            <DialogDescription>
              Delete &quot;{selected?.name}&quot;? This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={isPending}
            >
              {isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
