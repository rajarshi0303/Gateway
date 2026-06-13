"use server";

import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  createTemplateSchema,
  deleteTemplateSchema,
  updateTemplateSchema,
  playgroundSettingsSchema,
  type PlaygroundSettings,
} from "@/lib/validations/prompt-templates";
import type {
  DeleteTemplateResult,
  ListTemplatesResult,
  PromptTemplate,
  SaveTemplateResult,
} from "./template-state";

async function requireUser(): Promise<
  { ok: true; userId: string; orgId: string } | { ok: false; error: string }
> {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) return { ok: false, error: "Not authenticated." };
  return { ok: true, userId, orgId };
}

// Normalize a raw DB row into a PromptTemplate, parsing the stored JSONB blob
// through the schema so partial/legacy snapshots get filled with defaults.
function toTemplate(row: {
  id: string;
  name: string;
  settings: unknown;
  updated_at: string;
}): PromptTemplate {
  return {
    id: row.id,
    name: row.name,
    settings: playgroundSettingsSchema.parse(row.settings ?? {}),
    updated_at: row.updated_at,
  };
}

export async function listTemplates(): Promise<ListTemplatesResult> {
  const guard = await requireUser();
  if (!guard.ok) return { ok: false, error: guard.error };

  const { data, error } = await getSupabaseAdmin()
    .from("prompt_templates")
    .select("id,name,settings,updated_at")
    .eq("clerk_org_id", guard.orgId)
    .eq("clerk_user_id", guard.userId)
    .order("updated_at", { ascending: false });

  if (error) return { ok: false, error: "Failed to load templates." };

  return { ok: true, templates: (data ?? []).map(toTemplate) };
}

export async function createTemplate(
  name: string,
  settings: PlaygroundSettings,
): Promise<SaveTemplateResult> {
  const guard = await requireUser();
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = createTemplateSchema.safeParse({ name, settings });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const { data, error } = await getSupabaseAdmin()
    .from("prompt_templates")
    .insert({
      clerk_org_id: guard.orgId,
      clerk_user_id: guard.userId,
      name: parsed.data.name,
      settings: parsed.data.settings,
    })
    .select("id,name,settings,updated_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "A template with this name already exists." };
    }
    return { ok: false, error: "Failed to save template." };
  }

  return { ok: true, template: toTemplate(data) };
}

export async function updateTemplate(
  id: string,
  name: string,
  settings: PlaygroundSettings,
): Promise<SaveTemplateResult> {
  const guard = await requireUser();
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = updateTemplateSchema.safeParse({ id, name, settings });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const { data, error } = await getSupabaseAdmin()
    .from("prompt_templates")
    .update({
      name: parsed.data.name,
      settings: parsed.data.settings,
      updated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.id)
    .eq("clerk_org_id", guard.orgId)
    .eq("clerk_user_id", guard.userId)
    .select("id,name,settings,updated_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "A template with this name already exists." };
    }
    return { ok: false, error: "Failed to update template." };
  }
  if (!data) return { ok: false, error: "Template not found." };

  return { ok: true, template: toTemplate(data) };
}

export async function deleteTemplate(id: string): Promise<DeleteTemplateResult> {
  const guard = await requireUser();
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = deleteTemplateSchema.safeParse({ id });
  if (!parsed.success) return { ok: false, error: "Invalid id." };

  const { error } = await getSupabaseAdmin()
    .from("prompt_templates")
    .delete()
    .eq("id", parsed.data.id)
    .eq("clerk_org_id", guard.orgId)
    .eq("clerk_user_id", guard.userId);

  if (error) return { ok: false, error: "Failed to delete template." };

  return { ok: true };
}
