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

function missing(loc: Localized | undefined, lang: LangCode) {
  return !loc?.[lang]?.trim();
}

/** Translate one Localized text into `lang`, or return undefined (left missing, retried later). */
async function translateOne(loc: Localized, ownerLang: LangCode, lang: LangCode): Promise<string | undefined> {
  if (!missing(loc, lang)) return undefined;
  // Pivot through the clean English the LLM wrote for each step/rule: Indic-to-Indic direct
  // translation is noticeably less reliable (e.g. negations and numbers in house rules).
  const src = loc["en-IN"] ? "en-IN" : ownerLang;
  const text = loc[src] ?? "";
  if (!text) return undefined;
  try {
    return await translate(text, src, lang);
  } catch {
    return undefined; // the client shows English / the owner's words and retries later
  }
}

/**
 * Make sure every step, rule and the door line exist in `lang`, translating what's missing.
 * Translations run first, outside the save, and are then merged into the freshest copy of the
 * home, so two visitors in different languages (or a demo reset) can't overwrite each other.
 */
export async function ensureLocalized(home: Home, lang: LangCode): Promise<Home> {
  const doorEn = home.doorText?.["en-IN"] || doorSentenceEn(home.door);
  const needs =
    home.steps.some((s) => missing(s.text, lang)) ||
    home.rules.some((r) => missing(r.text, lang)) ||
    (doorEn && missing(home.doorText, lang));
  if (!needs) return home;

  const doorLoc: Localized = { ...(home.doorText ?? {}), "en-IN": doorEn };
  const jobs: (() => Promise<string | undefined>)[] = [
    ...home.steps.map((s) => () => translateOne(s.text, home.ownerLang, lang)),
    ...home.rules.map((r) => () => translateOne(r.text, home.ownerLang, lang)),
    () => (doorEn ? translateOne(doorLoc, "en-IN", lang) : Promise.resolve(undefined)),
  ];
  // Small concurrency to stay well inside rate limits.
  const results: (string | undefined)[] = [];
  for (let i = 0; i < jobs.length; i += 3) results.push(...(await Promise.all(jobs.slice(i, i + 3).map((j) => j()))));
  if (!results.some(Boolean)) return home;

  const stepOut = results.slice(0, home.steps.length);
  const ruleOut = results.slice(home.steps.length, home.steps.length + home.rules.length);
  const doorOut = results[results.length - 1];
  const updated = await updateHome(home.id, (h) => {
    // Match by the source text, not just the index, in case the home changed meanwhile.
    h.steps.forEach((s, i) => {
      const src = home.steps[i];
      if (stepOut[i] && src && missing(s.text, lang) && JSON.stringify(s.text["en-IN"]) === JSON.stringify(src.text["en-IN"])) s.text[lang] = stepOut[i];
    });
    h.rules.forEach((r) => {
      const j = home.rules.findIndex((x) => x.id === r.id);
      if (j >= 0 && ruleOut[j] && missing(r.text, lang)) r.text[lang] = ruleOut[j];
    });
    h.doorText = h.doorText ?? {};
    if (!h.doorText["en-IN"] && doorEn) h.doorText["en-IN"] = doorEn;
    if (doorOut && missing(h.doorText, lang)) h.doorText[lang] = doorOut;
  });
  return updated ?? home;
}
