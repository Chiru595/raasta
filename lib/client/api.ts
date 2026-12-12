"use client";
// Small fetch helpers with timeouts. They never throw: failures come back as { ok: false }.

export type ApiResult<T> = ({ ok: true } & T) | { ok: false; error: string };

async function withTimeout(input: RequestInfo, init: RequestInit = {}, ms = 30000): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(input, { ...init, signal: ctrl.signal, cache: "no-store" });
  } finally {
    clearTimeout(t);
  }
}

export async function getJSON<T>(url: string, ms?: number, headers?: Record<string, string>): Promise<ApiResult<T>> {
  try {
    const r = await withTimeout(url, { headers }, ms);
    return (await r.json()) as ApiResult<T>;
  } catch {
    return { ok: false, error: "network" };
  }
}

export async function postJSON<T>(url: string, body: unknown, ms?: number, headers?: Record<string, string>): Promise<ApiResult<T>> {
  try {
    const r = await withTimeout(
      url,
      { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) },
      ms,
    );
    return (await r.json()) as ApiResult<T>;
  } catch {
    return { ok: false, error: "network" };
  }
}

/** Header that unlocks owner-only API calls (see lib/owner.ts). */
export function ownerHeaders(ownerKey: string | null | undefined): Record<string, string> | undefined {
  return ownerKey ? { "x-raasta-owner-key": ownerKey } : undefined;
}

export interface SttResponse {
  transcript: string;
  lang: string | null;
  detected: string | null;
  fellBackFrom?: string;
  confidence: number | null;
  durationSec: number;
  words: number;
  quality: "ok" | "noise" | "error";
  audio?: string;
  demo: boolean;
}

export async function transcribe(
  wav: Blob,
  opts: { context: string; lang?: string; keep?: boolean },
): Promise<ApiResult<SttResponse>> {
  const form = new FormData();
  form.append("audio", wav, "audio.wav");
  form.append("context", opts.context);
  if (opts.lang) form.append("lang", opts.lang);
  if (opts.keep) form.append("keep", "1");
  try {
    const r = await withTimeout("/api/stt", { method: "POST", body: form }, 90000);
    return (await r.json()) as ApiResult<SttResponse>;
  } catch {
    return { ok: false, error: "network" };
  }
}

/** Stable random id for this visitor's browser session (used for relay threads and logs). */
export function visitorId(): string {
  try {
    let id = sessionStorage.getItem("raasta-visitor");
    if (!id) {
      id = `v-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
      sessionStorage.setItem("raasta-visitor", id);
    }
    return id;
  } catch {
    return `v-${Math.random().toString(36).slice(2, 12)}`;
  }
}
