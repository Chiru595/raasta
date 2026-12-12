// Server-only Sarvam AI client. All Sarvam calls live here so the key never reaches the browser.
// Contract checked against docs.sarvam.ai (2026-11):
//   STT   POST /speech-to-text        multipart, saaras:v4, language_code "unknown" = auto-detect, <= 30 s/request
//   MT    POST /translate             JSON, mayura:v1, source "auto" supported, <= 1000 chars
//   TTS   POST /text-to-speech        JSON, bulbul:v3, <= 2500 chars, returns base64 WAV in audios[]
//   LLM   POST /v1/chat/completions   OpenAI-style, sarvam-105b, reasoning_effort null, json_object
// In demo mode (no key) every function returns a deterministic mock instead of calling the network.
import crypto from "crypto";
import { sarvamKey } from "./config";
import { kv } from "./kv";
import { isLangCode, type LangCode } from "./languages";
import { buildDemoHome } from "./seed";

const BASE = "https://api.sarvam.ai";
const STT_MODEL = process.env.SARVAM_STT_MODEL || "saaras:v4";
const STT_MODE = process.env.SARVAM_STT_MODE || "transcribe";
const MT_MODEL = process.env.SARVAM_MT_MODEL || "mayura:v1";
const TTS_MODEL = process.env.SARVAM_TTS_MODEL || "bulbul:v3";
const TTS_SPEAKER = process.env.SARVAM_TTS_SPEAKER || "";
const LLM_MODEL = process.env.SARVAM_LLM_MODEL || "sarvam-105b";
const TIMEOUT_MS = 25000;

export class SarvamError extends Error {
  constructor(
    message: string,
    public status = 0,
    public code = "sarvam_error",
  ) {
    super(message);
  }
}

/**
 * Optional daily cap on live Sarvam calls (SARVAM_DAILY_LIMIT), for public deployments.
 * Over the cap, calls fail fast and every feature falls back to text + browser voice.
 */
async function checkBudget() {
  const limit = Number(process.env.SARVAM_DAILY_LIMIT || 0);
  if (!limit) return;
  const day = new Date().toISOString().slice(0, 10);
  let n = 0;
  try {
    n = await kv().incr(`usage:${day}`, 60 * 60 * 48);
  } catch {
    return; // never block on the counter itself
  }
  if (n > limit) throw new SarvamError("daily voice limit reached", 429, "daily_limit");
}

async function call(pathname: string, init: RequestInit & { json?: unknown }): Promise<unknown> {
  const key = sarvamKey();
  if (!key) throw new SarvamError("demo mode", 0, "demo");
  await checkBudget();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const headers: Record<string, string> = { "api-subscription-key": key };
    let body = init.body;
    if (init.json !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(init.json);
    }
    const res = await fetch(`${BASE}${pathname}`, { method: "POST", headers, body, signal: ctrl.signal });
    const text = await res.text();
    let data: unknown = null;
    try {
      data = JSON.parse(text);
    } catch {
      /* non-JSON error body */
    }
    if (!res.ok) {
      const err = (data as { error?: { message?: string; code?: string } } | null)?.error;
      console.error(`[sarvam] ${pathname} -> ${res.status} ${err?.code ?? ""} ${err?.message ?? text.slice(0, 200)}`);
      throw new SarvamError(err?.message ?? `HTTP ${res.status}`, res.status, err?.code ?? "http_error");
    }
    return data;
  } catch (e) {
    if (e instanceof SarvamError) throw e;
    const msg = e instanceof Error && e.name === "AbortError" ? "timeout" : String(e);
    console.error(`[sarvam] ${pathname} failed: ${msg}`);
    throw new SarvamError(msg, 0, "network");
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------- disk cache
// Every translation and TTS clip is cached by content hash so the same sentence
// is never paid for twice (important on a small credit budget).

const hash = (...parts: string[]) => crypto.createHash("sha256").update(parts.join("\u0000")).digest("hex").slice(0, 32);
const CACHE_TTL = 60 * 60 * 24 * 30; // 30 days

async function cacheGet(name: string): Promise<Buffer | null> {
  try {
    return await kv().getBin(`cache:${name.replace(/\./g, "_")}`);
  } catch {
    return null;
  }
}
async function cachePut(name: string, data: Buffer | string) {
  try {
    await kv().setBin(`cache:${name.replace(/\./g, "_")}`, Buffer.isBuffer(data) ? data : Buffer.from(data, "utf8"), CACHE_TTL);
  } catch (e) {
    console.error("[sarvam] cache write failed", e instanceof Error ? e.message : e);
  }
}

// ---------------------------------------------------------------- WAV helpers

interface WavInfo {
  sampleRate: number;
  channels: number;
  bits: number;
  data: Buffer;
}

export function parseWav(buf: Buffer): WavInfo | null {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") return null;
  let off = 12;
  let fmt: Omit<WavInfo, "data"> | null = null;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    const start = off + 8;
    if (id === "fmt ") {
      fmt = { channels: buf.readUInt16LE(start + 2), sampleRate: buf.readUInt32LE(start + 4), bits: buf.readUInt16LE(start + 14) };
    } else if (id === "data" && fmt) {
      return { ...fmt, data: buf.subarray(start, Math.min(buf.length, start + size)) };
    }
    off = start + size + (size % 2);
  }
  return null;
}

function makeWav(info: Omit<WavInfo, "data">, data: Buffer): Buffer {
  const h = Buffer.alloc(44);
  const byteRate = (info.sampleRate * info.channels * info.bits) / 8;
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write("WAVE", 8);
  h.write("fmt ", 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(info.channels, 22);
  h.writeUInt32LE(info.sampleRate, 24);
  h.writeUInt32LE(byteRate, 28);
  h.writeUInt16LE((info.channels * info.bits) / 8, 32);
  h.writeUInt16LE(info.bits, 34);
  h.write("data", 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

export function wavDurationSec(buf: Buffer): number {
  const w = parseWav(buf);
  if (!w) return 0;
  return w.data.length / ((w.sampleRate * w.channels * w.bits) / 8);
}

/** Root-mean-square level of 16-bit PCM, 0..1. Used to spot silent / noise-only recordings. */
export function wavRms(buf: Buffer): number {
  const w = parseWav(buf);
  if (!w || w.bits !== 16 || w.data.length < 2) return 0;
  let sum = 0;
  const n = Math.floor(w.data.length / 2);
  for (let i = 0; i < n; i++) {
    const s = w.data.readInt16LE(i * 2) / 32768;
    sum += s * s;
  }
  return Math.sqrt(sum / n);
}

/** Split a WAV into pieces of at most `maxSec` seconds (Sarvam's sync STT limit is 30 s). */
export function splitWav(buf: Buffer, maxSec = 28): Buffer[] {
  const w = parseWav(buf);
  if (!w) return [buf];
  const bytesPerSec = (w.sampleRate * w.channels * w.bits) / 8;
  const align = (w.channels * w.bits) / 8;
  const chunk = Math.floor((bytesPerSec * maxSec) / align) * align;
  if (w.data.length <= chunk) return [buf];
  const out: Buffer[] = [];
  for (let off = 0; off < w.data.length; off += chunk) {
    const piece = w.data.subarray(off, Math.min(w.data.length, off + chunk));
    if (piece.length > bytesPerSec * 0.3) out.push(makeWav(w, piece));
  }
  return out;
}

// ---------------------------------------------------------------- STT

export interface SttResult {
  transcript: string;
  /** Detected language as Sarvam returned it (may be unsupported, e.g. as-IN). */
  language: string | null;
  confidence: number | null;
  durationSec: number;
  rms: number;
  demo: boolean;
}

/** Demo transcripts by context, so judges can click through without a key. */
const DEMO_STT: Record<string, { text: string; lang: string }[]> = {
  language: [{ text: "Bangla", lang: "bn-IN" }],
  route: [
    {
      text:
        "ಮುಖ್ಯ ರಸ್ತೆಯಲ್ಲಿ ಗಣೇಶ ದೇವಸ್ಥಾನದ ಹತ್ತಿರ ಎಡಕ್ಕೆ ತಿರುಗಿ. ಸುಮಾರು 200 ಮೀಟರ್ ನೇರವಾಗಿ ಹೋಗಿ, ಬಸ್ ಸ್ಟಾಪ್ ಸಿಗುತ್ತದೆ. " +
        "ಬಸ್ ಸ್ಟಾಪ್ ನಂತರ 2nd Cross ಗೆ ಬಲಕ್ಕೆ ತಿರುಗಿ. ನಂದಿನಿ ಮಿಲ್ಕ್ ಬೂತ್ ದಾಟಿ ಸುಮಾರು 100 ಮೀಟರ್ ಮುಂದೆ ಹೋಗಿ. " +
        "ಬಲಗಡೆ ನೀಲಿ ಗೇಟ್ ಇರುವ ಮನೆ, ನಂಬರ್ 42. 2nd floor, ಫ್ಲಾಟ್ 204. ಗೇಟ್ ಒಳಗೆ ಎಡಗಡೆ ಲಿಫ್ಟ್ ಇದೆ.",
      lang: "kn-IN",
    },
  ],
  confirm: [{ text: "ಸರಿ, correct", lang: "kn-IN" }],
  // Read-back turn: first a spoken correction, then "correct".
  edit: [
    { text: "Step 3 change to 3rd Cross", lang: "kn-IN" },
    { text: "ಸರಿ, correct", lang: "kn-IN" },
  ],
  rules: [
    {
      text: "ಪಾರ್ಸೆಲ್ ಅನ್ನು ಸೆಕ್ಯುರಿಟಿ ಗಾರ್ಡ್ ಹತ್ತಿರ ಕೊಡಿ, ಬಾಗಿಲ ಬಳಿ ಇಡಬೇಡಿ, ಇದು ಮುಖ್ಯ. ರಾತ್ರಿ 9 ಗಂಟೆಯ ನಂತರ ಬೆಲ್ ಒತ್ತಬೇಡಿ, ಕಾಲ್ ಮಾಡಿ.",
      lang: "kn-IN",
    },
  ],
  ask: [
    { text: "মন্দিরের কাছে আছি, এখন কোন দিকে?", lang: "bn-IN" },
    { text: "বাস স্টপে আছি, এবার কোথায়?", lang: "bn-IN" },
    { text: "বাড়ির সামনে কি গাড়ি পার্ক করা যাবে?", lang: "bn-IN" },
  ],
  landmark: [{ text: "বাস স্টপ দেখতে পাচ্ছি", lang: "bn-IN" }],
  check: [{ text: "গার্ডের হাতে দেব", lang: "bn-IN" }],
  relay: [{ text: "গাড়ি কোথায় রাখব?", lang: "bn-IN" }],
  reply: [{ text: "ಗೇಟ್ ಹೊರಗೆ ಎಡಗಡೆ ಪಾರ್ಕ್ ಮಾಡಿ", lang: "kn-IN" }],
  owner: [{ text: "Emergency", lang: "en-IN" }],
  command: [{ text: "next", lang: "en-IN" }],
};
const demoCounters = new Map<string, number>();

export async function stt(wav: Buffer, opts: { context?: string; lang?: LangCode } = {}): Promise<SttResult> {
  const durationSec = wavDurationSec(wav);
  const rms = wavRms(wav);

  if (!sarvamKey()) {
    // Treat near-silent recordings as noise even in demo mode, so the noise path can be shown.
    if (rms < 0.004 || durationSec < 0.4) return { transcript: "", language: null, confidence: null, durationSec, rms, demo: true };
    const list = DEMO_STT[opts.context ?? "ask"] ?? DEMO_STT.ask;
    const n = demoCounters.get(opts.context ?? "ask") ?? 0;
    demoCounters.set(opts.context ?? "ask", n + 1);
    const pick = list[n % list.length];
    return { transcript: pick.text, language: pick.lang, confidence: 0.92, durationSec, rms, demo: true };
  }

  const pieces = splitWav(wav, 28);
  let language: string | null = opts.lang ?? null;
  let confidence: number | null = null;
  const transcribePiece = async (piece: Buffer, languageCode: string) => {
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(piece)], { type: "audio/wav" }), "audio.wav");
    form.append("model", STT_MODEL);
    form.append("mode", STT_MODE);
    form.append("language_code", languageCode);
    return (await call("/speech-to-text", { body: form })) as {
      transcript?: string;
      language_code?: string | null;
      language_probability?: number | null;
    };
  };
  // The first piece auto-detects the language; the rest (long owner recordings) reuse it and
  // run in parallel, so a 2-minute route takes about as long as two short requests.
  const first = await transcribePiece(pieces[0], language ?? "unknown");
  if (!language && first.language_code) language = first.language_code;
  if (typeof first.language_probability === "number") confidence = first.language_probability;
  // Only Sarvam-supported codes are valid hints; an odd detection falls back to auto-detect.
  const rest = await Promise.all(pieces.slice(1).map((p) => transcribePiece(p, isLangCode(language) ? language : "unknown")));
  const texts = [first, ...rest].map((r) => r.transcript?.trim() ?? "").filter(Boolean);
  return { transcript: texts.join(" ").trim(), language, confidence, durationSec, rms, demo: false };
}

// ---------------------------------------------------------------- Translation

/** Canned translations for the demo's preset voice lines (relay, questions, replies). */
const DEMO_PHRASES: Partial<Record<LangCode, string>>[] = [
  { "bn-IN": "গাড়ি কোথায় রাখব?", "kn-IN": "ಗಾಡಿ ಎಲ್ಲಿ ನಿಲ್ಲಿಸಲಿ?", "hi-IN": "गाड़ी कहाँ रखूँ?", "en-IN": "Where should I park?" },
  { "kn-IN": "ಗೇಟ್ ಹೊರಗೆ ಎಡಗಡೆ ಪಾರ್ಕ್ ಮಾಡಿ", "bn-IN": "গেটের বাইরে বাঁদিকে পার্ক করুন।", "hi-IN": "गेट के बाहर बाईं ओर पार्क करें।", "en-IN": "Park outside the gate, on the left." },
  { "bn-IN": "বাড়ির সামনে কি গাড়ি পার্ক করা যাবে?", "kn-IN": "ಮನೆ ಮುಂದೆ ಗಾಡಿ ಪಾರ್ಕ್ ಮಾಡಬಹುದಾ?", "hi-IN": "क्या घर के सामने गाड़ी पार्क कर सकते हैं?", "en-IN": "Can I park in front of the house?" },
  { "bn-IN": "মন্দিরের কাছে আছি, এখন কোন দিকে?", "kn-IN": "ದೇವಸ್ಥಾನದ ಹತ್ತಿರ ಇದ್ದೇನೆ, ಈಗ ಯಾವ ಕಡೆ?", "en-IN": "I'm near the temple, which way now?" },
  { "bn-IN": "বাস স্টপে আছি, এবার কোথায়?", "kn-IN": "ಬಸ್ ಸ್ಟಾಪ್ ಹತ್ತಿರ ಇದ್ದೇನೆ, ಈಗ ಎಲ್ಲಿಗೆ?", "en-IN": "I'm at the bus stop, where now?" },
  { "bn-IN": "গার্ডের হাতে দেব", "en-IN": "I will give it to the guard." },
  { "bn-IN": "বাস স্টপ দেখতে পাচ্ছি", "en-IN": "I can see the bus stop." },
];

/** Demo translation: look the sentence up in the seeded home; otherwise return it unchanged. */
function demoTranslate(text: string, target: LangCode): string {
  const home = buildDemoHome();
  const pool = [...home.steps.map((s) => s.text), ...home.rules.map((r) => r.text), home.doorText, ...DEMO_PHRASES];
  for (const loc of pool) {
    if (Object.values(loc).some((v) => v?.trim() === text.trim())) return loc[target] ?? loc["en-IN"] ?? text;
  }
  return text;
}

function splitForLimit(text: string, max: number): string[] {
  if (text.length <= max) return [text];
  const sentences = text.match(/[^.!?।]+[.!?।]?\s*/g) ?? [text];
  const out: string[] = [];
  let cur = "";
  for (const s of sentences) {
    if ((cur + s).length > max && cur) {
      out.push(cur);
      cur = "";
    }
    cur += s.length > max ? s.slice(0, max) : s;
  }
  if (cur) out.push(cur);
  return out;
}

export async function translate(text: string, source: LangCode | "auto", target: LangCode): Promise<string> {
  const clean = text.trim();
  if (!clean || source === target) return clean;
  if (!sarvamKey()) return demoTranslate(clean, target);

  const key = `mt-${hash(MT_MODEL, source, target, clean)}.txt`;
  const cached = await cacheGet(key);
  if (cached) return cached.toString("utf8");

  const parts = splitForLimit(clean, 900);
  const out: string[] = [];
  for (const p of parts) {
    const r = (await call("/translate", {
      json: {
        input: p,
        source_language_code: source,
        target_language_code: target,
        model: MT_MODEL,
        mode: "modern-colloquial",
        numerals_format: "international",
      },
    })) as { translated_text?: string };
    out.push((r.translated_text ?? p).trim());
  }
  const result = out.join(" ");
  await cachePut(key, result);
  return result;
}

// ---------------------------------------------------------------- TTS

/** Returns WAV bytes, or null in demo mode (the browser then uses speechSynthesis). */
export async function tts(text: string, lang: LangCode): Promise<Buffer | null> {
  const clean = text.trim().slice(0, 2400);
  if (!clean || !sarvamKey()) return null;
  const key = `tts-${hash(TTS_MODEL, TTS_SPEAKER, lang, clean)}.wav`;
  const cached = await cacheGet(key);
  if (cached) return cached;

  const body: Record<string, unknown> = {
    text: clean,
    language_code: lang,
    model: TTS_MODEL,
    pace: 0.95,
    speech_sample_rate: 22050,
    enable_preprocessing: true,
  };
  if (TTS_SPEAKER) body.speaker = TTS_SPEAKER;
  const r = (await call("/text-to-speech", { json: body })) as { audios?: string[] };
  const b64 = r.audios?.[0];
  if (!b64) throw new SarvamError("empty audio", 0, "empty");
  const buf = Buffer.from(b64, "base64");
  await cachePut(key, buf);
  return buf;
}

// ---------------------------------------------------------------- LLM

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

function extractJson(s: string): unknown {
  const trimmed = s.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    const m = trimmed.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error("no JSON object in reply");
  }
}

/**
 * Ask the LLM for JSON. `validate` returns an error string if the shape is wrong;
 * on invalid output we retry once, telling the model what was wrong.
 */
export async function chatJson<T>(
  messages: ChatMessage[],
  validate: (x: unknown) => string | null,
  opts: { maxTokens?: number; temperature?: number } = {},
): Promise<T> {
  const convo = [...messages];
  let lastErr = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = (await call("/v1/chat/completions", {
      json: {
        model: LLM_MODEL,
        messages: convo,
        temperature: opts.temperature ?? 0.2,
        max_tokens: opts.maxTokens ?? 1200,
        reasoning_effort: null,
        response_format: { type: "json_object" },
      },
    })) as { choices?: { message?: { content?: string | null } }[] };
    const content = r.choices?.[0]?.message?.content ?? "";
    try {
      const parsed = extractJson(content);
      const problem = validate(parsed);
      if (!problem) return parsed as T;
      lastErr = problem;
    } catch (e) {
      lastErr = e instanceof Error ? e.message : "invalid JSON";
    }
    convo.push({ role: "assistant", content: content || "(empty)" });
    convo.push({ role: "user", content: `That was invalid (${lastErr}). Reply again with ONLY the corrected JSON object.` });
  }
  throw new SarvamError(`LLM returned invalid JSON: ${lastErr}`, 0, "invalid_json");
}

export function normaliseLang(code: string | null | undefined): LangCode | null {
  return isLangCode(code) ? code : null;
}
