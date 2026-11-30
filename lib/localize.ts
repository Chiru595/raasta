// Translate a home's steps, rules and door line into a visitor language once, then cache
// the result in the home's JSON so every later visitor in that language costs nothing.
import { translate } from "./sarvam";
import { updateHome } from "./store";
import type { Door, Home, Localized } from "./types";
import type { LangCode } from "./languages";

export function doorSentenceEn(d: Door): string {
  const head = [d.floor, d.flat && `flat ${d.flat}`].filter(Boolean).join(", ");
  return [head && `${head}.`, d.gate && !head.includes(d.gate) ? `${d.gate}.` : "", d.notes].filter(Boolean).join(" ").trim();
}

function missing(loc: Localized, lang: LangCode) {
  return !loc[lang]?.trim();
}

async function fill(loc: Localized, ownerLang: LangCode, lang: LangCode) {
  if (!missing(loc, lang)) return;
  // Pivot through the clean English the LLM wrote for each step/rule: Indic-to-Indic direct
  // translation is noticeably less reliable (e.g. negations and numbers in house rules).
  const src = loc["en-IN"] ? "en-IN" : ownerLang;
  const text = loc[src] ?? loc["en-IN"] ?? "";
  if (!text) return;
  try {
    loc[lang] = await translate(text, src, lang);
  } catch {
    // Leave it missing: the client shows English / the owner's words and retries later.
  }
}

/** Returns true if anything was translated (and saved). */
export async function ensureLocalized(home: Home, lang: LangCode): Promise<Home> {
  const needs =
    home.steps.some((s) => missing(s.text, lang)) ||
    home.rules.some((r) => missing(r.text, lang)) ||
    (doorSentenceEn(home.door) && missing(home.doorText ?? {}, lang));
  if (!needs) return home;

  const updated = await updateHome(home.id, async (h) => {
    h.doorText = h.doorText ?? {};
    if (!h.doorText["en-IN"]) h.doorText["en-IN"] = doorSentenceEn(h.door);
    const jobs = [
      ...h.steps.map((s) => () => fill(s.text, h.ownerLang, lang)),
      ...h.rules.map((r) => () => fill(r.text, h.ownerLang, lang)),
      () => fill(h.doorText, "en-IN", lang),
    ];
    // Small concurrency to stay well inside rate limits.
    for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map((j) => j()));
  });
  return updated ?? home;
}
