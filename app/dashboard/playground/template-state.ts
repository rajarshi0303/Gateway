import type { PlaygroundSettings } from "@/lib/validations/prompt-templates";

// A saved prompt template as surfaced to the client.
export type PromptTemplate = {
  id: string;
  name: string;
  settings: PlaygroundSettings;
  updated_at: string;
};

export type ListTemplatesResult =
  | { ok: true; templates: PromptTemplate[] }
  | { ok: false; error: string };

export type SaveTemplateResult =
  | { ok: true; template: PromptTemplate }
  | { ok: false; error: string };

export type DeleteTemplateResult =
  | { ok: true }
  | { ok: false; error: string };
