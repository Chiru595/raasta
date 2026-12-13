"use client";
// Browser speechSynthesis fallback (used in demo mode and whenever Sarvam TTS fails).
import { browserLang, type LangCode } from "@/lib/languages";

let voicesReady: Promise<SpeechSynthesisVoice[]> | null = null;

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return Promise.resolve([]);
  if (voicesReady) return voicesReady;
  voicesReady = new Promise((resolve) => {
    const v = speechSynthesis.getVoices();
    if (v.length) return resolve(v);
    const done = () => resolve(speechSynthesis.getVoices());
    speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1200);
  });
  return voicesReady;
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
}

// Utterances stay referenced until they end: Chrome can garbage-collect a speaking utterance,
// which silently drops its end event.
const live = new Set<SpeechSynthesisUtterance>();

/** Sentence-sized pieces: Chrome cuts a single utterance off after about 15 seconds. */
export function chunks(text: string, max = 160): string[] {
  const out: string[] = [];
  let cur = "";
  const push = () => {
    if (cur.trim()) out.push(cur.trim());
    cur = "";
  };
  for (const part of text.match(/[^.!?।॥\n]+[.!?।॥]*\s*/g) ?? [text]) {
    if (cur && (cur + part).length > max) push();
    if (part.length <= max) {
      cur += part;
      continue;
    }
    for (const w of part.split(/(\s+)/)) {
      if (cur && (cur + w).length > max) push();
      cur += w;
    }
  }
  push();
  return out.length ? out : [text];
}

/** Speak text with the best local voice for the language. Resolves when finished (or on error). */
export async function speakBrowser(text: string, lang: LangCode, rate = 0.95): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
  const voices = await loadVoices();
  const tag = browserLang(lang);
  const base = tag.split("-")[0];
  const voice =
    voices.find((v) => v.lang === tag) ??
    voices.find((v) => v.lang.replace("_", "-").startsWith(base)) ??
    undefined;
  stopSpeaking();
  const pieces = chunks(text);
  return new Promise((resolve) => {
    let finished = false;
    let started = false;
    let idle = 0;
    const t0 = Date.now();
    let poll: ReturnType<typeof setInterval> | undefined;
    let cap: ReturnType<typeof setTimeout> | undefined;
    const done = () => {
      if (finished) return;
      finished = true;
      clearInterval(poll);
      clearTimeout(cap);
      resolve();
    };
    pieces.forEach((piece, i) => {
      const u = new SpeechSynthesisUtterance(piece);
      u.lang = tag;
      if (voice) u.voice = voice;
      u.rate = rate;
      live.add(u);
      u.onstart = () => (started = true);
      const end = () => {
        live.delete(u);
        if (i === pieces.length - 1) done();
      };
      u.onend = end;
      u.onerror = end;
      speechSynthesis.speak(u);
    });
    // Safety net for browsers that never fire onend: finish once the engine has gone quiet,
    // never on a guessed duration (a guess cuts long Indic sentences off mid-way).
    poll = setInterval(() => {
      if (speechSynthesis.speaking || speechSynthesis.pending) {
        started = true;
        idle = 0;
      } else if (started ? ++idle >= 2 : Date.now() - t0 > 5000) done();
    }, 300);
    cap = setTimeout(done, Math.min(120000, 8000 + text.length * 250));
  });
}
