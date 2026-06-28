"use client";

// Owns all persistent playground settings state (the fields mirrored by
// playgroundSettingsSchema) plus the UI disclosure toggles and the
// last-selected-template persistence. Shared by the chat client and the compare
// client so both render an identical settings panel from one source of truth.

import { useEffect, useState } from "react";
import type { PlaygroundModelGroup, RoutingGoal } from "./models";
import { modelProvider } from "./playground-helpers";
import type { FallbackTarget, ToolChoice, ToolDef } from "./types";
import type { PromptTemplate } from "./template-state";
import {
  playgroundSettingsSchema,
  type PlaygroundMetadataKey,
  type PlaygroundSettings,
} from "@/lib/validations/prompt-templates";

const LAST_TEMPLATE_STORAGE_KEY = "playground:lastTemplateId";

// Default settings snapshot, derived from the schema defaults (single source of
// truth) — used to reset the panel back to a blank state.
const DEFAULT_PLAYGROUND_SETTINGS: PlaygroundSettings = playgroundSettingsSchema.parse({});

type MetadataTag = { key: PlaygroundMetadataKey; value: string };

export type PlaygroundSettingsController = {
  // Core
  model: string;
  setModel: (v: string) => void;
  // Intelligent routing (model "auto", Chat Completions only)
  routingGoal: RoutingGoal;
  setRoutingGoal: (v: RoutingGoal) => void;
  routingTask: string;
  setRoutingTask: (v: string) => void;
  compareModels: string[];
  setCompareModels: React.Dispatch<React.SetStateAction<string[]>>;
  system: string;
  setSystem: (v: string) => void;
  temperature: string;
  setTemperature: (v: string) => void;
  maxTokens: string;
  setMaxTokens: (v: string) => void;
  topP: string;
  setTopP: (v: string) => void;
  // Reliability
  retries: string;
  setRetries: (v: string) => void;
  totalTimeoutSec: string;
  setTotalTimeoutSec: (v: string) => void;
  perAttemptTimeoutSec: string;
  setPerAttemptTimeoutSec: (v: string) => void;
  fallbackTargets: FallbackTarget[];
  setFallbackTargets: React.Dispatch<React.SetStateAction<FallbackTarget[]>>;
  // Response format
  responseFormatMode: "off" | "json_object" | "json_schema";
  setResponseFormatMode: (v: "off" | "json_object" | "json_schema") => void;
  jsonSchemaName: string;
  setJsonSchemaName: (v: string) => void;
  jsonSchemaText: string;
  setJsonSchemaText: (v: string) => void;
  // Tools
  tools: ToolDef[];
  setTools: React.Dispatch<React.SetStateAction<ToolDef[]>>;
  toolChoice: ToolChoice;
  setToolChoice: (v: ToolChoice) => void;
  // Provider options (Anthropic)
  extendedThinking: boolean;
  setExtendedThinking: React.Dispatch<React.SetStateAction<boolean>>;
  thinkingBudget: string;
  setThinkingBudget: (v: string) => void;
  topK: string;
  setTopK: (v: string) => void;
  serviceTier: string;
  setServiceTier: (v: string) => void;
  // Metadata
  metadataTags: MetadataTag[];
  setMetadataTags: React.Dispatch<React.SetStateAction<MetadataTag[]>>;
  // API mode / streaming
  apiMode: "chat" | "responses";
  isResponsesMode: boolean;
  handleApiModeChange: (mode: "chat" | "responses") => void;
  streamMode: boolean;
  setStreamMode: React.Dispatch<React.SetStateAction<boolean>>;
  // UI disclosure toggles
  showReliability: boolean;
  setShowReliability: React.Dispatch<React.SetStateAction<boolean>>;
  showProviderOptions: boolean;
  setShowProviderOptions: React.Dispatch<React.SetStateAction<boolean>>;
  showMetadata: boolean;
  setShowMetadata: React.Dispatch<React.SetStateAction<boolean>>;
  showResponseFormat: boolean;
  setShowResponseFormat: React.Dispatch<React.SetStateAction<boolean>>;
  showTools: boolean;
  setShowTools: React.Dispatch<React.SetStateAction<boolean>>;
  // Snapshot API (powers prompt templates)
  currentSettings: PlaygroundSettings;
  applySettings: (s: PlaygroundSettings) => void;
  resetSettings: () => void;
  // Template selection
  selectedTemplateId: string | null;
  setSelectedTemplateId: (id: string | null) => void;
};

export function usePlaygroundSettings(opts: {
  modelGroups: PlaygroundModelGroup[];
  initialTemplates: PromptTemplate[];
  // Invoked when API mode switches to "responses" (chat client clears staged
  // images, which is conversation-specific and stays in that component).
  onApiModeChangeToResponses?: () => void;
}): PlaygroundSettingsController {
  const { modelGroups, initialTemplates, onApiModeChangeToResponses } = opts;

  // ── Core ──
  const [model, setModel] = useState<string>(playgroundSettingsSchema.parse({}).model);
  // ── Intelligent routing (model "auto") ──
  const [routingGoal, setRoutingGoal] = useState(DEFAULT_PLAYGROUND_SETTINGS.routingGoal);
  const [routingTask, setRoutingTask] = useState(DEFAULT_PLAYGROUND_SETTINGS.routingTask);
  const [compareModels, setCompareModels] = useState<string[]>(
    DEFAULT_PLAYGROUND_SETTINGS.compareModels,
  );
  const [system, setSystem] = useState("");
  const [temperature, setTemperature] = useState("");
  const [maxTokens, setMaxTokens] = useState("");
  const [topP, setTopP] = useState("");
  // ── Reliability ──
  const [retries, setRetries] = useState("");
  const [totalTimeoutSec, setTotalTimeoutSec] = useState("");
  const [perAttemptTimeoutSec, setPerAttemptTimeoutSec] = useState("");
  const [fallbackTargets, setFallbackTargets] = useState<FallbackTarget[]>([]);
  // ── Response format ──
  const [responseFormatMode, setResponseFormatMode] = useState<"off" | "json_object" | "json_schema">("off");
  const [jsonSchemaName, setJsonSchemaName] = useState("response");
  const [jsonSchemaText, setJsonSchemaText] = useState("");
  // ── Tools ──
  const [tools, setTools] = useState<ToolDef[]>([]);
  const [toolChoice, setToolChoice] = useState<ToolChoice>("auto");
  // ── Provider options (Anthropic) ──
  const [extendedThinking, setExtendedThinking] = useState(false);
  const [thinkingBudget, setThinkingBudget] = useState("5000");
  const [topK, setTopK] = useState("");
  const [serviceTier, setServiceTier] = useState("");
  // ── Metadata ──
  const [metadataTags, setMetadataTags] = useState<MetadataTag[]>([]);
  // ── API mode / streaming ──
  const [apiMode, setApiMode] = useState<"chat" | "responses">("chat");
  const isResponsesMode = apiMode === "responses";
  const [streamMode, setStreamMode] = useState(true);
  // ── UI disclosure toggles ──
  const [showReliability, setShowReliability] = useState(false);
  const [showProviderOptions, setShowProviderOptions] = useState(false);
  const [showMetadata, setShowMetadata] = useState(false);
  const [showResponseFormat, setShowResponseFormat] = useState(false);
  const [showTools, setShowTools] = useState(false);
  // ── Template selection ──
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  // Snap to the first OpenAI model when entering Responses mode from a non-OpenAI
  // model. Handled in the handler (not an effect) to avoid cascading renders.
  function handleApiModeChange(newMode: "chat" | "responses") {
    if (newMode === "responses" && modelProvider(model) !== "openai") {
      const firstOpenAI = modelGroups.find((g) => g.key === "openai")?.models[0]?.id;
      if (firstOpenAI) setModel(firstOpenAI);
    }
    if (newMode === "responses") onApiModeChangeToResponses?.();
    setApiMode(newMode);
  }

  // A snapshot of the current persistent settings (excludes conversation state
  // and UI-only toggles). Mirrors playgroundSettingsSchema.
  const currentSettings: PlaygroundSettings = {
    model,
    routingGoal,
    routingTask,
    compareModels,
    system,
    temperature,
    maxTokens,
    topP,
    retries,
    totalTimeoutSec,
    perAttemptTimeoutSec,
    fallbackTargets,
    responseFormatMode,
    jsonSchemaName,
    jsonSchemaText,
    tools,
    toolChoice,
    extendedThinking,
    thinkingBudget,
    topK,
    serviceTier,
    metadataTags,
    apiMode,
    streamMode,
  };

  // Populate the panel from a saved template. Values come from a snapshot that
  // was produced by the UI, so they're applied directly.
  function applySettings(s: PlaygroundSettings) {
    setModel(s.model);
    setRoutingGoal(s.routingGoal);
    setRoutingTask(s.routingTask);
    setCompareModels(s.compareModels);
    setSystem(s.system);
    setTemperature(s.temperature);
    setMaxTokens(s.maxTokens);
    setTopP(s.topP);
    setRetries(s.retries);
    setTotalTimeoutSec(s.totalTimeoutSec);
    setPerAttemptTimeoutSec(s.perAttemptTimeoutSec);
    setFallbackTargets(s.fallbackTargets);
    setResponseFormatMode(s.responseFormatMode);
    setJsonSchemaName(s.jsonSchemaName);
    setJsonSchemaText(s.jsonSchemaText);
    setTools(s.tools);
    setToolChoice(s.toolChoice);
    setExtendedThinking(s.extendedThinking);
    setThinkingBudget(s.thinkingBudget);
    setTopK(s.topK);
    setServiceTier(s.serviceTier);
    setMetadataTags(s.metadataTags);
    setApiMode(s.apiMode);
    setStreamMode(s.streamMode);
  }

  // Reset the whole settings panel to defaults and deselect the active template
  // (clears the persisted selection via the localStorage effect below).
  function resetSettings() {
    applySettings(DEFAULT_PLAYGROUND_SETTINGS);
    setSelectedTemplateId(null);
  }

  // Restore the last-selected template on mount: re-select it and apply its
  // settings so the user resumes where they left off. Runs once.
  useEffect(() => {
    const lastId = localStorage.getItem(LAST_TEMPLATE_STORAGE_KEY);
    if (!lastId) return;
    const template = initialTemplates.find((t) => t.id === lastId);
    if (template) {
      // Restoring client-only persisted state on mount necessarily calls
      // setState in an effect (localStorage isn't available during render).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      applySettings(template.settings);
      setSelectedTemplateId(template.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist the selected template id across refreshes.
  useEffect(() => {
    if (selectedTemplateId) {
      localStorage.setItem(LAST_TEMPLATE_STORAGE_KEY, selectedTemplateId);
    } else {
      localStorage.removeItem(LAST_TEMPLATE_STORAGE_KEY);
    }
  }, [selectedTemplateId]);

  return {
    model, setModel,
    routingGoal, setRoutingGoal,
    routingTask, setRoutingTask,
    compareModels, setCompareModels,
    system, setSystem,
    temperature, setTemperature,
    maxTokens, setMaxTokens,
    topP, setTopP,
    retries, setRetries,
    totalTimeoutSec, setTotalTimeoutSec,
    perAttemptTimeoutSec, setPerAttemptTimeoutSec,
    fallbackTargets, setFallbackTargets,
    responseFormatMode, setResponseFormatMode,
    jsonSchemaName, setJsonSchemaName,
    jsonSchemaText, setJsonSchemaText,
    tools, setTools,
    toolChoice, setToolChoice,
    extendedThinking, setExtendedThinking,
    thinkingBudget, setThinkingBudget,
    topK, setTopK,
    serviceTier, setServiceTier,
    metadataTags, setMetadataTags,
    apiMode, isResponsesMode, handleApiModeChange,
    streamMode, setStreamMode,
    showReliability, setShowReliability,
    showProviderOptions, setShowProviderOptions,
    showMetadata, setShowMetadata,
    showResponseFormat, setShowResponseFormat,
    showTools, setShowTools,
    currentSettings, applySettings, resetSettings,
    selectedTemplateId, setSelectedTemplateId,
  };
}
