import { newId, saveHome } from "@/lib/store";
import { isLangCode, type LangCode } from "@/lib/languages";
import { doorSentenceEn } from "@/lib/localize";
import { translate } from "@/lib/sarvam";
import type { Door, Home, Localized, Rule, Step, VisitorTag } from "@/lib/types";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const AUDIO_NAME = /^[a-z0-9_-]{1,80}\.wav$/;
const TAGS: VisitorTag[] = ["delivery", "house_help", "all"];

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined);

/** Keep only supported languages with non-empty strings. Never trust the client's shape. */
function cleanLocalized(x: unknown, max = 600): Localized {
  const out: Localized = {};
  if (x && typeof x === "object") {
    for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
      if (isLangCode(k) && typeof v === "string" && v.trim()) out[k] = v.trim().slice(0, max);
    }
  }
  return out;
}

function cleanStep(s: Partial<Step>, i: number): Step {
  return {
    step_no: i + 1,
    landmark: str(s.landmark, 120),
    action: str(s.action, 80),
    distance_hint: str(s.distance_hint, 80),
    text: cleanLocalized(s.text),
    audio: typeof s.audio === "string" && AUDIO_NAME.test(s.audio) ? s.audio : undefined,
    audioStart: num(s.audioStart),
    audioEnd: num(s.audioEnd),
  };
}

function cleanRule(r: Partial<Rule>, i: number): Rule {
  const tags = Array.isArray(r.tags) ? r.tags.filter((t): t is VisitorTag => TAGS.includes(t)) : [];
  return {
    id: /^[a-zA-Z0-9_-]{1,60}$/.test(String(r.id ?? "")) ? String(r.id) : `rule-${newId(6)}-${i}`,
    text: cleanLocalized(r.text, 400),
    important: r.important === true,
    tags: tags.length ? [...new Set(tags)] : ["all"],
    audio: typeof r.audio === "string" && AUDIO_NAME.test(r.audio) ? r.audio : undefined,
  };
}

/**
 * Every step and rule should carry a clean English version: it is the pivot for translating
 * into visitor languages and what the LLM reads to answer questions. Steps the owner typed or
 * edited by hand may lack it, so fill it in from the owner's own words.
 */
async function fillEnglish(items: { text: Localized }[], ownerLang: LangCode) {
  if (ownerLang === "en-IN") return;
  const todo = items.filter((x) => !x.text["en-IN"] && x.text[ownerLang]);
  for (let i = 0; i < todo.length; i += 3) {
    await Promise.all(
      todo.slice(i, i + 3).map(async (x) => {
        const src = x.text[ownerLang]!;
        const en = await translate(src, ownerLang, "en-IN").catch(() => "");
        if (en && en !== src) x.text["en-IN"] = en;
      }),
    );
  }
}

/** Create a home from the owner's confirmed draft. Returns the private owner key once. */
export const POST = safe(async (req: Request) => {
  const b = (await req.json().catch(() => ({}))) as {
    ownerName?: string;
    label?: string;
    ownerLang?: string;
    pin?: { lat: number; lng: number } | null;
    steps?: Partial<Step>[];
    door?: Partial<Door>;
    rules?: Partial<Rule>[];
  };
  if (!isLangCode(b.ownerLang) || !Array.isArray(b.steps)) return fail(400, "Please add at least one step.");
  const ownerLang = b.ownerLang;
  const steps = b.steps
    .slice(0, 15)
    .map(cleanStep)
    .filter((s) => Object.keys(s.text).length > 0)
    .map((s, i) => ({ ...s, step_no: i + 1 }));
  if (steps.length === 0) return fail(400, "Please add at least one step.");
  const rules = (Array.isArray(b.rules) ? b.rules : [])
    .slice(0, 15)
    .map(cleanRule)
    .filter((r) => Object.keys(r.text).length > 0);
  await fillEnglish([...steps, ...rules], ownerLang);

  const d = b.door ?? {};
  const door: Door = { gate: str(d.gate, 200), floor: str(d.floor, 60), flat: str(d.flat, 30), notes: str(d.notes, 300) };
  const doorEn = doorSentenceEn(door);
  const doorText: Home["doorText"] = { "en-IN": doorEn };
  if (doorEn && ownerLang !== "en-IN") doorText[ownerLang] = await translate(doorEn, "en-IN", ownerLang).catch(() => doorEn);

  const lat = Number(b.pin?.lat);
  const lng = Number(b.pin?.lng);
  const pin = b.pin && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
  const ownerName = str(b.ownerName, 60);

  const home: Home = {
    id: newId(),
    ownerKey: newId(24),
    createdAt: new Date().toISOString(),
    ownerName,
    ownerLang,
    label: (str(b.label, 120) || (ownerName ? `${ownerName}'s home` : "My home")).slice(0, 120),
    pin,
    steps,
    door,
    doorText,
    rules,
    relay: [],
    visitorLog: [],
    emergency: { active: false },
  };
  await saveHome(home);
  return ok({ id: home.id, ownerKey: home.ownerKey });
});
