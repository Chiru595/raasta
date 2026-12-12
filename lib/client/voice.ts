"use client";
// Speaking: Sarvam TTS clips (cached in the browser Cache API so steps replay offline),
// falling back to the browser's speechSynthesis in demo mode or on any error.
import type { LangCode } from "@/lib/languages";
import { speakBrowser, stopSpeaking } from "./speech";

const CACHE = "raasta-tts-v1";
const browserOnly = new Set<string>(); // texts the server told us to speak locally (204)
let audioEl: HTMLAudioElement | null = null;
let token = 0; // bumps on every new playback (interrupts the current one)
let chain = 0; // bumps on stopAll (also cancels a running sayAll sequence)
// Resolves the clip that is playing right now. Pausing an <audio> element fires no "ended"
// event, so without this an interrupted clip's promise would never settle and any flow
// awaiting it (arrival checks, sayAll) would hang in live mode.
let settleCurrent: (() => void) | null = null;

type Listener = (speaking: boolean) => void;
const listeners = new Set<Listener>();
let speaking = false;
function setSpeaking(v: boolean) {
  speaking = v;
  listeners.forEach((l) => l(v));
}
export function onSpeaking(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}
export const isSpeaking = () => speaking;

const ttsUrl = (text: string, lang: LangCode) => `/api/tts?lang=${lang}&text=${encodeURIComponent(text.slice(0, 1200))}`;

async function cachedClip(text: string, lang: LangCode): Promise<Blob | null> {
  const url = ttsUrl(text, lang);
  if (browserOnly.has(url)) return null;
  try {
    const cache = "caches" in window ? await caches.open(CACHE) : null;
    const hit = await cache?.match(url);
    if (hit) return await hit.blob();
    const res = await fetch(url);
    if (res.status !== 200) {
      browserOnly.add(url);
      return null;
    }
    await cache?.put(url, res.clone()).catch(() => undefined);
    return await res.blob();
  } catch {
    return null; // offline and not cached
  }
}

/** Warm the cache so these lines can be spoken offline later. */
export async function prefetch(texts: string[], lang: LangCode) {
  for (const t of texts) if (t.trim()) await cachedClip(t, lang);
}

function interrupt() {
  token++;
  stopSpeaking();
  if (audioEl) {
    audioEl.pause();
    audioEl.removeAttribute("src");
  }
  const settle = settleCurrent;
  settleCurrent = null;
  settle?.();
  setSpeaking(false);
}

/** Stop everything, including a running sayAll() sequence. */
export function stopAll() {
  chain++;
  interrupt();
}

/** Resolves true when the clip ended or was interrupted, false if it could not be played. */
function playBlobOrUrl(src: string, start?: number, end?: number, my = token): Promise<boolean> {
  return new Promise((resolve) => {
    if (!audioEl) audioEl = new Audio();
    const el = audioEl;
    el.src = src;
    let done = false;
    const finish = (played = true) => {
      if (done) return;
      done = true;
      if (settleCurrent === finish) settleCurrent = null;
      el.ontimeupdate = null;
      el.onended = null;
      el.onerror = null;
      el.onloadedmetadata = null;
      resolve(played);
    };
    settleCurrent = finish;
    el.onended = () => finish(true);
    el.onerror = () => finish(false);
    if (end !== undefined) {
      el.ontimeupdate = () => {
        if (el.currentTime >= end || my !== token) {
          el.pause();
          finish(true);
        }
      };
    }
    el.onloadedmetadata = () => {
      if (start) el.currentTime = start;
    };
    el.play().catch(() => finish(false));
  });
}

/** Speak a line in a language. Resolves when finished or interrupted. */
export async function say(text: string, lang: LangCode): Promise<void> {
  if (!text?.trim()) return;
  interrupt();
  const my = ++token;
  setSpeaking(true);
  try {
    const clip = await cachedClip(text, lang);
    if (my !== token) return;
    let played = false;
    if (clip) {
      const url = URL.createObjectURL(clip);
      played = await playBlobOrUrl(url, undefined, undefined, my);
      URL.revokeObjectURL(url);
    }
    // No clip (demo mode, Sarvam down) or it failed to decode/play: use the browser's own voice.
    if (!played && my === token) await speakBrowser(text, lang);
  } finally {
    if (my === token) setSpeaking(false);
  }
}

/** Speak several lines in order; stops if interrupted by another say/stopAll. */
export async function sayAll(lines: { text: string; lang: LangCode }[], gapMs = 250): Promise<boolean> {
  const session = ++chain;
  for (const l of lines) {
    if (session !== chain) return false;
    await say(l.text, l.lang);
    if (session !== chain) return false;
    if (gapMs) await new Promise((r) => setTimeout(r, gapMs));
  }
  return session === chain;
}

/** Play a stored recording (optionally a time span of it), e.g. the owner's own voice. */
export async function playClip(url: string, start?: number, end?: number) {
  interrupt();
  const my = ++token;
  setSpeaking(true);
  try {
    await playBlobOrUrl(url, start, end, my);
  } finally {
    if (my === token) setSpeaking(false);
  }
}
