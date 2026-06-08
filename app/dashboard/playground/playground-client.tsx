"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_MODEL, PLAYGROUND_MODELS } from "./models";

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: unknown };
    if (typeof body.error === "string" && body.error.length > 0) {
      return body.error;
    }
  } catch {
    /* fall through to status text */
  }
  return `Request failed (${res.status})`;
}

export function PlaygroundClient() {
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [system, setSystem] = useState("");
  const [prompt, setPrompt] = useState("");
  const [temperature, setTemperature] = useState("");
  const [maxTokens, setMaxTokens] = useState("");
  const [topP, setTopP] = useState("");
  const [output, setOutput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    if (isStreaming || prompt.trim().length === 0) return;

    setIsStreaming(true);
    setError(null);
    setOutput("");

    try {
      const res = await fetch("/api/playground/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          system: system.trim() || undefined,
          prompt,
          temperature: temperature !== "" ? parseFloat(temperature) : undefined,
          maxTokens: maxTokens !== "" ? parseInt(maxTokens, 10) : undefined,
          topP: topP !== "" ? parseFloat(topP) : undefined,
        }),
      });

      if (!res.ok || !res.body) {
        const message = await readError(res);
        setError(message);
        toast.error(message);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setOutput((prev) => prev + decoder.decode(value, { stream: true }));
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
      toast.error(message);
    } finally {
      setIsStreaming(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* ── Composer ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Request</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">Model</label>
            <Select value={model} onValueChange={setModel}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PLAYGROUND_MODELS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* ── Generation parameters ── */}
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                Temperature
              </label>
              <Input
                type="number"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                placeholder="1"
                min={0}
                max={2}
                step={0.1}
                disabled={isStreaming}
              />
              <span className="text-[11px] text-muted-foreground">0 – 2</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                Max tokens
              </label>
              <Input
                type="number"
                value={maxTokens}
                onChange={(e) => setMaxTokens(e.target.value)}
                placeholder="default"
                min={1}
                max={16384}
                step={1}
                disabled={isStreaming}
              />
              <span className="text-[11px] text-muted-foreground">
                1 – 16 384
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                Top P
              </label>
              <Input
                type="number"
                value={topP}
                onChange={(e) => setTopP(e.target.value)}
                placeholder="1"
                min={0}
                max={1}
                step={0.01}
                disabled={isStreaming}
              />
              <span className="text-[11px] text-muted-foreground">0 – 1</span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              System prompt{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </label>
            <Textarea
              value={system}
              onChange={(e) => setSystem(e.target.value)}
              placeholder="You are a helpful assistant."
              className="min-h-20"
              disabled={isStreaming}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              Message
            </label>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask anything…"
              className="min-h-32"
              disabled={isStreaming}
            />
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleSend}
              disabled={isStreaming || prompt.trim().length === 0}
            >
              {isStreaming ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              {isStreaming ? "Streaming…" : "Send"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ── Response ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Response</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          ) : output.length > 0 ? (
            <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap break-words text-sm text-foreground">
              {output}
            </pre>
          ) : (
            <p className="text-sm text-muted-foreground">
              {isStreaming
                ? "Waiting for the first token…"
                : "The model's response will appear here."}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
