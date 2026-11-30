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
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = tag;
    if (voice) u.voice = voice;
    u.rate = rate;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
    // Safety net: some browsers never fire onend.
    setTimeout(resolve, Math.min(30000, 1500 + text.length * 90));
  });
}
