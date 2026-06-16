import { auth } from "@clerk/nextjs/server";

export class BackendError extends Error {
  readonly status: number;
  readonly body: unknown;
  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = "BackendError";
    this.status = status;
    this.body = body;
  }
}

function getBackendUrl(): string {
  const url = process.env.BACKEND_URL;
  if (!url) {
    throw new Error(
      "BACKEND_URL is not set. Add it to .env.local (e.g. BACKEND_URL=http://localhost:5000).",
    );
  }
  return url.replace(/\/$/, "");
}

async function authorizedHeaders(extra?: HeadersInit): Promise<Headers> {
  const { getToken } = await auth();
  const token = await getToken();
  if (!token) {
    throw new BackendError(401, "No active Clerk session.", null);
  }
  const headers = new Headers(extra);
  headers.set("Authorization", `Bearer ${token}`);
  return headers;
}

async function parseJsonOrNull(res: Response): Promise<unknown> {
  if (res.status === 204) return null;
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<unknown> {
  const { json, headers: initHeaders, ...rest } = init;
  const headers = await authorizedHeaders(initHeaders);
  if (json !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${getBackendUrl()}${path}`, {
    ...rest,
    headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    cache: "no-store",
  });

  const body = await parseJsonOrNull(res);

  if (!res.ok) {
    let msg = `Backend request failed (${res.status})`;
    if (body && typeof body === "object" && "error" in body) {
      const errField = (body as { error: unknown }).error;
      if (typeof errField === "string" && errField.length > 0) msg = errField;
    }
    throw new BackendError(res.status, msg, body);
  }

  return body;
}

export const backend = {
  get: (path: string) => request(path, { method: "GET" }),
  post: (path: string, json: unknown) => request(path, { method: "POST", json }),
  put: (path: string, json: unknown) => request(path, { method: "PUT", json }),
  delete: (path: string) => request(path, { method: "DELETE" }),
};
