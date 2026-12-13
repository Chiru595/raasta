// Task-level AI functions. Each one uses the Sarvam LLM when a key is set and falls back
// to a deterministic, data-grounded heuristic in demo mode or when the API fails, so the
// app never dead-ends on an AI error.
import { chatJson, translate } from "./sarvam";
import { sarvamKey } from "./config";
import type { Door, Home, Rule, Step, VisitorTag } from "./types";
import type { LangCode } from "./languages";
import { buildDemoHome } from "./seed";

const live = () => sarvamKey() !== null;

async function tryLive<T>(label: string, fn: () => Promise<T>, fallback: () => T | Promise<T>): Promise<T> {
  if (!live()) return fallback();
  try {
    return await fn();
  } catch (e) {
    console.error(`[ai] ${label} fell back:`, e instanceof Error ? e.message : e);
    return fallback();
  }
}

const sentences = (t: string) =>
  (t.match(/[^.!?।\n]+[.!?।]?/g) ?? []).map((s) => s.trim()).filter((s) => s.length > 1);

// ------------------------------------------------------------------ concept matching
// Landmark concepts across languages, used to ground heuristic answers and GPS-less matching.
const CONCEPTS: Record<string, string[]> = {
  temple: ["temple", "mandir", "मंदिर", "मन्दिर", "ದೇವಸ್ಥಾನ", "ದೇವಾಲಯ", "গুড়ি", "মন্দির", "கோவில்", "గుడి", "देऊळ", "ക്ഷേത്രം", "મંદિર", "ਮੰਦਰ", "ମନ୍ଦିର", "ganesh", "ganesha", "गणेश", "ಗಣೇಶ", "গণেশ"],
  bus: ["bus", "बस", "ಬಸ್", "বাস", "பஸ்", "பேருந்து", "బస్", "ബസ്", "બસ", "ਬੱਸ", "ବସ୍"],
  milk: ["milk", "nandini", "dairy", "दूध", "डेयरी", "ಮಿಲ್ಕ್", "ನಂದಿನಿ", "ಹಾಲು", "মিল্ক", "নন্দিনী", "দুধ", "பால்", "పాల"],
  cross: ["cross", "क्रॉस", "ಕ್ರಾಸ್", "ক্রস", "கிராஸ்", "క్రాస్"],
  gate: ["gate", "गेट", "ಗೇಟ್", "গেট", "கேட்", "గేట్", "ഗേറ്റ്", "ગેટ", "ਗੇਟ", "ଗେଟ"],
  main: ["main road", "मेन रोड", "मुख्य सड़क", "ಮುಖ್ಯ ರಸ್ತೆ", "ಮೇನ್ ರೋಡ್", "প্রধান রাস্তা", "মেন রোড", "மெயின் ரோடு"],
  park: ["park", "पार्क", "ಪಾರ್ಕ್", "পার্ক"],
  school: ["school", "स्कूल", "ಶಾಲೆ", "ಸ್ಕೂಲ್", "স্কুল"],
  hospital: ["hospital", "अस्पताल", "ಆಸ್ಪತ್ರೆ", "হাসপাতাল"],
  shop: ["shop", "store", "दुकान", "ಅಂಗಡಿ", "দোকান"],
  church: ["church", "चर्च", "ಚರ್ಚ್", "গির্জা"],
  mosque: ["mosque", "masjid", "मस्जिद", "ಮಸೀದಿ", "মসজিদ"],
};

function conceptsIn(text: string): Set<string> {
  const t = text.toLowerCase();
  const hits = new Set<string>();
  for (const [k, words] of Object.entries(CONCEPTS)) if (words.some((w) => t.includes(w.toLowerCase()))) hits.add(k);
  return hits;
}

function stepConcepts(s: Step): Set<string> {
  return conceptsIn([s.landmark, ...Object.values(s.text)].join(" "));
}

/** Which step's landmark does the visitor mention? Returns index or -1. Prefers the landmark field. */
export function matchStep(home: Pick<Home, "steps">, ...utterances: string[]): number {
  const said = conceptsIn(utterances.join(" "));
  const lower = utterances.join(" ").toLowerCase();
  let best = -1;
  let bestScore = 0;
  home.steps.forEach((s, i) => {
    const landmarkHits = conceptsIn(s.landmark);
    let score = 0;
    for (const c of said) {
      if (landmarkHits.has(c)) score += 3;
      else if (stepConcepts(s).has(c)) score += 1;
    }
    // Exact landmark words (proper nouns such as "Nandini") count strongly.
    for (const w of s.landmark.toLowerCase().split(/\s+/)) if (w.length > 3 && lower.includes(w)) score += 2;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

// ------------------------------------------------------------------ route parsing

export interface RouteDraft {
  steps: Step[];
  door: Door;
}

interface LlmStep {
  step_no: number;
  landmark: string;
  action: string;
  distance_hint: string;
  text: string;
  text_en: string;
  quote?: string;
}

const ROUTE_SYSTEM = `You turn a home owner's spoken directions into structured steps for visitors.
Return ONLY a JSON object:
{"steps":[{"step_no":1,"landmark":"","action":"","distance_hint":"","text":"","text_en":"","quote":""}],
 "door":{"gate":"","floor":"","flat":"","notes":""}}
Rules:
- One step per landmark or turn, in order, starting from the main road. Never merge two landmarks
  (e.g. a temple and a bus stop) into one step. Usually 4 to 8 steps.
- Put floor, flat, lift and stairs details ONLY in "door", not in the steps; the last step is arriving at the gate/house.
- "text": one short instruction sentence in the SAME language and script as the transcript.
- "text_en": the same instruction in simple English.
- "landmark", "action", "distance_hint": short English phrases. Keep proper nouns exactly as spoken (temple names, shop names, "2nd Cross"). Never correct or rename them.
- Keep English words the owner used (gate, floor, cross, lift) unchanged inside "text".
- "quote": the exact words from the transcript this step came from.
- "door": gate description, floor, flat number and any notes (lift, stairs, bell). Use "" if not mentioned.
- Never invent steps, distances or landmarks that are not in the transcript.
- Speech transcripts are often one long sentence joined by commas: split it at every landmark or turn.

Example transcript (Hindi): "मेन रोड पर मंदिर के पास लेफ्ट लो, दो सौ मीटर सीधा जाओ बस स्टॉप आएगा, उसके बाद सेकंड क्रॉस में राइट, मिल्क बूथ के आगे ब्लू गेट, थर्ड फ्लोर फ्लैट तीन सौ एक"
Example output:
{"steps":[
 {"step_no":1,"landmark":"Temple","action":"Turn left","distance_hint":"","text":"मेन रोड पर मंदिर के पास लेफ्ट लो।","text_en":"On the main road, turn left at the temple.","quote":"मेन रोड पर मंदिर के पास लेफ्ट लो"},
 {"step_no":2,"landmark":"Bus stop","action":"Go straight","distance_hint":"200 m","text":"दो सौ मीटर सीधा जाओ, बस स्टॉप आएगा।","text_en":"Go straight for 200 metres to the bus stop.","quote":"दो सौ मीटर सीधा जाओ बस स्टॉप आएगा"},
 {"step_no":3,"landmark":"2nd Cross","action":"Turn right","distance_hint":"after the bus stop","text":"उसके बाद सेकंड क्रॉस में राइट।","text_en":"After that, turn right into 2nd Cross.","quote":"उसके बाद सेकंड क्रॉस में राइट"},
 {"step_no":4,"landmark":"Blue gate","action":"Stop","distance_hint":"past the milk booth","text":"मिल्क बूथ के आगे ब्लू गेट।","text_en":"The blue gate, just past the milk booth.","quote":"मिल्क बूथ के आगे ब्लू गेट"}],
 "door":{"gate":"Blue gate","floor":"3rd floor","flat":"301","notes":""}}`;

/** Rough count of landmark/turn mentions, used to reject over-merged step lists. */
function cueCount(t: string): number {
  const cues = /(left|right|straight|ಎಡ|ಬಲ|ನೇರ|बाएँ|बाएं|दाएँ|दाएं|लेफ्ट|राइट|सीधा|सीधे|বাঁ|ডান|সোজা|இடது|வலது|నేరుగా|ఎడమ|కుడి|डावीकडे|उजवीकडे|ഇടത്|വലത്|ડાબ|જમણ|ਖੱਬੇ|ਸੱਜੇ|ବାମ|ଡାହାଣ|ದಾಟಿ|पार|পেরিয়ে|gate|ಗೇಟ್|गेट|গেট)/gi;
  return (t.match(cues) ?? []).length;
}

function validRoute(x: unknown): string | null {
  const o = x as { steps?: unknown; door?: unknown };
  if (!o || !Array.isArray(o.steps) || o.steps.length === 0) return "steps must be a non-empty array";
  for (const s of o.steps as LlmStep[]) {
    if (typeof s?.text !== "string" || !s.text.trim()) return "each step needs text";
    if (typeof s?.text_en !== "string") return "each step needs text_en";
  }
  if (o.door && typeof o.door !== "object") return "door must be an object";
  return null;
}

const FLOOR_RE = /(\d+\s*(?:st|nd|rd|th)?\s*floor|ground floor)/i;
const FLAT_RE = /(?:flat|ಫ್ಲಾಟ್|फ्लैट|ফ্ল্যাট|apartment|no\.?|number|ನಂಬರ್|नंबर|নম্বর)\s*[:#]?\s*(\d{1,5}[a-z]?)/i;

function heuristicDoor(t: string): Door {
  const floor = t.match(FLOOR_RE)?.[1] ?? "";
  const flats = [...t.matchAll(new RegExp(FLAT_RE.source, "gi"))].map((m) => m[1]);
  const flat = flats.length ? flats[flats.length - 1] : "";
  const gate = /gate|ಗೇಟ್|गेट|গেট/i.test(t) ? (sentences(t).find((s) => /gate|ಗೇಟ್|गेट|গেট/i.test(s)) ?? "") : "";
  const notes = sentences(t).find((s) => /lift|elevator|ಲಿಫ್ಟ್|लिफ्ट|লিফট|stairs|सीढ़ी/i.test(s)) ?? "";
  return { gate: gate.slice(0, 80), floor, flat, notes };
}

export async function parseRoute(transcript: string, lang: LangCode): Promise<RouteDraft> {
  let strictChecks = 0;
  return tryLive(
    "parseRoute",
    async () => {
      const r = await chatJson<{ steps: LlmStep[]; door?: Partial<Door> }>(
        [
          { role: "system", content: ROUTE_SYSTEM },
          { role: "user", content: `Language: ${lang}\nTranscript:\n${transcript}` },
        ],
        (x) => {
          const base = validRoute(x);
          if (base) return base;
          // Strict on the first answer only: if a long route came back over-merged, ask once to split it.
          if (strictChecks++ > 0) return null;
          const steps = (x as { steps: LlmStep[] }).steps;
          const want = Math.min(5, cueCount(transcript) - 2);
          if (steps.length < want) return `only ${steps.length} steps, but the transcript mentions about ${want} landmarks or turns: split them, one step each`;
          const mixed = steps.find((st) => cueCount(st.text.replace(/gate|ಗೇಟ್|गेट|গেট/gi, "")) >= 2);
          return mixed ? `step ${mixed.step_no} combines two instructions ("${mixed.text}"): split it into separate steps` : null;
        },
        { maxTokens: 2500 },
      );
      const steps: Step[] = r.steps.map((s, i) => ({
        step_no: i + 1,
        landmark: String(s.landmark ?? "").trim(),
        action: String(s.action ?? "").trim(),
        distance_hint: String(s.distance_hint ?? "").trim(),
        text: { [lang]: s.text.trim(), "en-IN": (s.text_en || s.text).trim() },
        quote: s.quote,
      }));
      const door: Door = {
        gate: String(r.door?.gate ?? ""),
        floor: String(r.door?.floor ?? ""),
        flat: String(r.door?.flat ?? ""),
        notes: String(r.door?.notes ?? ""),
      };
      return { steps, door };
    },
    async () => heuristicRoute(transcript, lang),
  );
}

const CONCEPT_LABEL: Record<string, string> = {
  temple: "Temple", bus: "Bus stop", milk: "Milk booth", gate: "Gate", main: "Main road", park: "Park",
  school: "School", hospital: "Hospital", shop: "Shop", church: "Church", mosque: "Mosque",
};
const DOOR_ONLY = /(floor|ಫ್ಲಾಟ್|फ्लैट|ফ্ল্যাট|flat|lift|ಲಿಫ್ಟ್|लिफ्ट|লিফট)/i;
const DIRECTION = /(left|right|straight|turn|ಎಡ|ಬಲ|ನೇರ|ತಿರುಗಿ|बाएँ|दाएँ|सीधे|মুড়|বাঁ|ডান|সোজা|ঘুর)/i;

function landmarkOf(p: string, en: string): string {
  const cross = (en + " " + p).match(/\b(\d+\s*(?:st|nd|rd|th)\s*(?:cross|main))\b/i);
  if (cross) return cross[1].replace(/\s+/g, " ").replace(/^(\d+)\s*/, "$1").replace(/cross/i, "Cross").replace(/main/i, "Main");
  const c = [...conceptsIn(p + " " + en)].find((k) => k !== "cross");
  if (!c) return "";
  // Keep a proper-noun prefix from English if present ("Nandini milk booth", "Ganesha temple").
  const words = CONCEPTS[c].filter((w) => /^[a-z ]+$/.test(w));
  for (const w of words) {
    const m = en.match(new RegExp(`((?:[A-Z][a-z]+\\s)?${w}(?:\\s(?:booth|stop|stand|road))?)`, "i"));
    if (m) return m[1].replace(/^\w/, (x) => x.toUpperCase());
  }
  return CONCEPT_LABEL[c] ?? c;
}

async function heuristicRoute(transcript: string, lang: LangCode): Promise<RouteDraft> {
  // Demo: the preset route recording maps to the polished seeded steps.
  const demo = buildDemoHome();
  if (transcript.includes(demo.steps[0].text["kn-IN"]!.slice(0, 20))) {
    return {
      steps: demo.steps.map((s) => ({ ...s, text: { "kn-IN": s.text["kn-IN"], "en-IN": s.text["en-IN"] }, quote: s.text["kn-IN"] })),
      door: demo.door,
    };
  }
  const door = heuristicDoor(transcript);
  const parts = sentences(transcript)
    .filter((p) => !(DOOR_ONLY.test(p) && !DIRECTION.test(p)))
    .slice(0, 10);
  const steps: Step[] = [];
  for (const [i, p] of parts.entries()) {
    const en = lang === "en-IN" ? p : await translate(p, lang, "en-IN").catch(() => p);
    const both = p + " " + en;
    steps.push({
      step_no: i + 1,
      landmark: landmarkOf(p, en),
      action: /left|ಎಡ|बाएँ|বাঁ/i.test(both) ? "Turn left" : /right|ಬಲ|दाएँ|ডান/i.test(both) ? "Turn right" : "Go straight",
      distance_hint: (both.match(/\d+\s*(?:m\b|metres?|meters?|ಮೀಟರ್|मीटर|মিটার)/i) ?? [""])[0],
      text: { [lang]: p, "en-IN": en },
      quote: p,
    });
  }
  return { steps: steps.length ? steps : [{ step_no: 1, landmark: "", action: "", distance_hint: "", text: { [lang]: transcript } }], door };
}

// ------------------------------------------------------------------ voice edits

const EDIT_SYSTEM = `You fix ONE step in a list of direction steps, based on the owner's spoken correction.
The owner may name the step by number ("change step 3 to ...", "ಹಂತ 3 ...") OR by its landmark ("after the bus stop it's 3rd cross, not 2nd").
Return ONLY JSON: {"changed_step": <number of the existing step to replace, or null>, "step": {"landmark","action","distance_hint","text","text_en"} or null, "door": {...only if the owner corrected gate/floor/flat/lift}}
Rules: never add, remove or reorder steps; you only rewrite the one existing step the owner means. Keep what the owner did not ask to change
(e.g. "3rd cross, not 2nd" keeps the rest of that step's sentence). "text" is in the owner's language, "text_en" is clean English.
Keep proper nouns as spoken. If it's unclear which step is meant, return {"changed_step": null, "step": null}.`;

function validEdit(n: number) {
  return (x: unknown): string | null => {
    const o = x as { changed_step?: unknown; step?: LlmStep | null };
    if (!o || typeof o !== "object") return "must be an object";
    if (o.changed_step === null || o.changed_step === undefined) return null;
    const k = Number(o.changed_step);
    if (!Number.isInteger(k) || k < 1 || k > n) return `changed_step must be 1..${n} or null`;
    if (!o.step || typeof o.step.text !== "string" || !o.step.text.trim()) return "step.text required";
    return null;
  };
}

export async function applyEdit(
  draft: RouteDraft,
  instruction: string,
  lang: LangCode,
): Promise<RouteDraft & { changed: number | null }> {
  const asLlm = draft.steps.map((s) => ({
    step_no: s.step_no,
    landmark: s.landmark,
    action: s.action,
    distance_hint: s.distance_hint,
    text: s.text[lang] ?? s.text["en-IN"] ?? "",
    text_en: s.text["en-IN"] ?? "",
  }));
  return tryLive(
    "applyEdit",
    async () => {
      const r = await chatJson<{ changed_step: number | null; step: LlmStep | null; door?: Partial<Door> }>(
        [
          { role: "system", content: EDIT_SYSTEM },
          {
            role: "user",
            content: `Owner language: ${lang}\nCurrent: ${JSON.stringify({ steps: asLlm, door: draft.door })}\nOwner said: ${instruction}`,
          },
        ],
        validEdit(draft.steps.length),
        { maxTokens: 800 },
      );
      const door = { ...draft.door, ...(r.door ?? {}) } as Door;
      if (r.changed_step == null || !r.step) {
        // The LLM couldn't tell which step; the offline matcher may still catch "step 3 ..." style edits.
        const h = heuristicEdit(draft, instruction, lang);
        return h.changed ? h : { ...draft, door, changed: null };
      }
      const k = Number(r.changed_step) - 1;
      // Replace exactly one step in place: the step count and order never change.
      const steps: Step[] = draft.steps.map((old, i) =>
        i !== k
          ? old
          : {
              step_no: old.step_no,
              landmark: r.step!.landmark ?? old.landmark,
              action: r.step!.action ?? old.action,
              distance_hint: r.step!.distance_hint ?? old.distance_hint,
              // The owner's original voice clip no longer matches the corrected words.
              text: { [lang]: r.step!.text, "en-IN": r.step!.text_en || r.step!.text },
            },
      );
      return { steps, door, changed: k + 1 };
    },
    () => heuristicEdit(draft, instruction, lang),
  );
}

const NATIVE_DIGITS: Record<string, string> = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
  "೦": "0", "೧": "1", "೨": "2", "೩": "3", "೪": "4", "೫": "5", "೬": "6", "೭": "7", "೮": "8", "೯": "9",
  "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
};
const toAscii = (s: string) => s.replace(/[०-९೦-೯০-৯]/g, (d) => NATIVE_DIGITS[d] ?? d);

function heuristicEdit(draft: RouteDraft, instruction: string, lang: LangCode): RouteDraft & { changed: number | null } {
  const ins = toAscii(instruction);
  const n = Number(ins.match(/(?:step|ಹಂತ|कदम|ধাপ|स्टेप|ಸ್ಟೆಪ್)\s*(\d+)/i)?.[1] ?? ins.match(/(\d+)/)?.[1]);
  const target = draft.steps.findIndex((s) => s.step_no === n);
  const newValue = ins.match(/\bto\s+(.+)$/i)?.[1]?.trim();
  if (target < 0 || !newValue) return { ...draft, changed: null };
  const steps = draft.steps.map((s) => ({ ...s, text: { ...s.text } }));
  const s = steps[target];
  const old = s.landmark;
  if (old && Object.values(s.text).some((v) => v?.includes(old))) {
    for (const k of Object.keys(s.text) as LangCode[]) s.text[k] = s.text[k]!.replace(old, newValue);
  } else {
    s.text = { [lang]: newValue, "en-IN": newValue };
  }
  s.landmark = newValue;
  return { steps, door: draft.door, changed: s.step_no };
}

// ------------------------------------------------------------------ house rules

const IMPORTANT_WORDS = [
  "this is important", "important", "zaroori", "jaruri", "ज़रूरी", "जरूरी", "ಇದು ಮುಖ್ಯ", "ಮುಖ್ಯ", "জরুরি", "গুরুত্বপূর্ণ",
  "முக்கியம்", "ముఖ్యం", "महत्त्वाचे", "महत्वाचे", "പ്രധാനം", "મહત્વનું", "ਜ਼ਰੂਰੀ", "ଜରୁରୀ",
];
const DELIVERY_WORDS = ["parcel", "package", "delivery", "courier", "food", "order", "ಪಾರ್ಸೆಲ್", "पार्सल", "পার্সেল", "डिलीवरी", "ಡೆಲಿವರಿ"];
const HELP_WORDS = ["maid", "cook", "house help", "kaamwali", "बाई", "ಕೆಲಸದವರು", "কাজের", "servant", "cleaning"];

const RULES_SYSTEM = `Split a home owner's spoken house rules into separate rules for visitors.
Return ONLY JSON: {"rules":[{"text":"","text_en":"","important":false,"tags":["all"]}]}
- "text": the rule as one short sentence in the SAME language and script as the transcript, without the "this is important" phrase.
- "text_en": simple English.
- "important": true only if the owner said the rule is important ("this is important", "zaroori", "ಮುಖ್ಯ", "জরুরি" or similar in any language).
  The phrase applies ONLY to the rule spoken right before it (or the rule it is part of), never to later rules.
- "tags": any of "delivery", "house_help", "all". Use "delivery" for parcels/food, "house_help" for maids/cooks, otherwise "all".
- Never add rules the owner did not say.`;

export async function parseRules(transcript: string, lang: LangCode): Promise<Rule[]> {
  const mk = (text: string, en: string, important: boolean, tags: VisitorTag[], i: number): Rule => ({
    id: `rule-${Date.now().toString(36)}-${i}`,
    text: { [lang]: text, "en-IN": en },
    important,
    tags: tags.length ? tags : ["all"],
  });
  return tryLive(
    "parseRules",
    async () => {
      const r = await chatJson<{ rules: { text: string; text_en: string; important: boolean; tags: VisitorTag[] }[] }>(
        [
          { role: "system", content: RULES_SYSTEM },
          { role: "user", content: `Language: ${lang}\nTranscript:\n${transcript}` },
        ],
        (x) => (Array.isArray((x as { rules?: unknown })?.rules) ? null : "rules must be an array"),
      );
      return r.rules
        .filter((x) => x?.text)
        .map((x, i) =>
          mk(x.text, x.text_en || x.text, Boolean(x.important), (x.tags ?? []).filter((t) => ["delivery", "house_help", "all"].includes(t)), i),
        );
    },
    async () => {
      const out: Rule[] = [];
      for (const [i, raw] of sentences(transcript).entries()) {
        const lower = raw.toLowerCase();
        const important = IMPORTANT_WORDS.some((w) => lower.includes(w.toLowerCase()));
        let text = raw;
        for (const w of IMPORTANT_WORDS) text = text.replace(new RegExp(`[,\\s]*${w}[.!]?`, "i"), "");
        text = text.trim().replace(/[,\s]+$/, "") + (/[.!?।]$/.test(text.trim()) ? "" : ".");
        if (text.length < 3) {
          // "This is important." said as its own sentence flags the previous rule.
          if (important && out.length) out[out.length - 1].important = true;
          continue;
        }
        const en = lang === "en-IN" ? text : await translate(text, lang, "en-IN").catch(() => text);
        const both = (text + " " + en).toLowerCase();
        const tags: VisitorTag[] = [];
        if (DELIVERY_WORDS.some((w) => both.includes(w.toLowerCase()))) tags.push("delivery");
        if (HELP_WORDS.some((w) => both.includes(w.toLowerCase()))) tags.push("house_help");
        out.push(mk(text, en, important, tags, i));
      }
      return out;
    },
  );
}

// ------------------------------------------------------------------ visitor questions

export interface AskContext {
  distanceM?: number | null;
  bearing?: string | null;
  currentStep?: number;
}

export interface AskResult {
  unsure: boolean;
  answerEn?: string;
  /** Step the visitor is at (index into steps) when known. */
  atStep?: number;
  /** House rule the answer came from, when the question was about a rule. */
  ruleId?: string;
  /** Either-or clarification built from two real landmarks. */
  clarify?: [string, string];
}

const ASK_SYSTEM = `You help a visitor reach a home and follow its house rules, using ONLY the owner's data below.
Return ONLY JSON: {"answer": "<at most 2 short sentences in English>", "unsure": false, "at_step": <step_no or null>, "rule_id": "<id of the house rule used, or null>"}
Rules:
- Use only the steps, door details, house rules and the visitor's distance/bearing given. Never invent directions, landmarks, distances, rules or facts.
- If the visitor names a landmark from the steps, tell them the next instruction after it and set "at_step" to that landmark's step.
- If the question is about something a house rule covers (where to leave a parcel, ringing the bell, whom to call), answer from that rule and set "rule_id".
- If the answer is not in the data (parking, timings, prices, anything the owner didn't mention), return {"unsure": true}.
- If the question is too vague to tell where they are, return {"unsure": false, "clarify": true}.
- Keep proper nouns and English words like gate, floor, cross unchanged.`;

export async function answerQuestion(home: Home, questionEn: string, questionOrig: string, ctx: AskContext): Promise<AskResult> {
  const heuristic = (): AskResult => heuristicAnswer(home, questionEn + " " + questionOrig, ctx);
  return tryLive(
    "answerQuestion",
    async () => {
      const data = {
        steps: home.steps.map((s) => ({ step_no: s.step_no, landmark: s.landmark, instruction: s.text["en-IN"] ?? Object.values(s.text)[0] ?? "" })),
        door: home.door,
        house_rules: home.rules.map((r) => ({ id: r.id, rule: r.text["en-IN"] ?? Object.values(r.text)[0] ?? "" })),
        visitor: {
          distance_to_home_m: ctx.distanceM == null ? "unknown" : Math.round(ctx.distanceM),
          direction_to_home: ctx.bearing ?? "unknown",
          currently_on_step: (ctx.currentStep ?? 0) + 1,
        },
      };
      const r = await chatJson<{ answer?: string; unsure?: boolean; at_step?: number | string | null; rule_id?: string | null; clarify?: boolean }>(
        [
          { role: "system", content: ASK_SYSTEM },
          { role: "user", content: `DATA: ${JSON.stringify(data)}\nVISITOR QUESTION: ${questionEn}` },
        ],
        (x) => (x && typeof x === "object" ? null : "must be an object"),
        { maxTokens: 300 },
      );
      if (r.clarify) return { unsure: false, clarify: clarifyPair(home, ctx) };
      if (r.unsure || !r.answer) return { unsure: true };
      // The model sometimes returns numbers as strings ("3"); accept both, ignore anything out of range.
      const stepNo = Number(r.at_step);
      const at = Number.isInteger(stepNo) && stepNo >= 1 && stepNo <= home.steps.length ? stepNo - 1 : undefined;
      const ruleId = home.rules.some((x) => x.id === r.rule_id) ? String(r.rule_id) : undefined;
      return { unsure: false, answerEn: r.answer, atStep: at, ruleId };
    },
    heuristic,
  );
}

const VAGUE = ["where", "kidhar", "kahan", "kaha", "lost", "which way", "किधर", "कहाँ", "कहां", "কোথায়", "কোন দিকে", "ಎಲ್ಲಿ", "ಯಾವ ಕಡೆ", "எங்கே", "ఎక్కడ", "कुठे"];

function clarifyPair(home: Home, ctx: AskContext): [string, string] | undefined {
  const named = home.steps.filter((s) => s.landmark);
  if (named.length < 2) return undefined;
  const i = Math.min(Math.max(ctx.currentStep ?? 0, 0), named.length - 2);
  return [named[i].landmark, named[i + 1].landmark];
}

// Topics house rules are usually about, across languages, to match a question to a rule offline.
const RULE_TOPICS: Record<string, string[]> = {
  delivery: ["parcel", "package", "delivery", "courier", "food", "order", "ಪಾರ್ಸೆಲ್", "पार्सल", "পার্সেল", "डिलीवरी", "ಡೆಲಿವರಿ", "ডেলিভারি", "பார்சல்", "పార్సెల్"],
  bell: ["bell", "doorbell", "ring", "घंटी", "बेल", "ಬೆಲ್", "বেল", "பெல்", "బెల్"],
  call: ["call", "phone", "फ़ोन", "फोन", "कॉल", "ಕಾಲ್", "ಫೋನ್", "ফোন", "কল", "போன்", "ఫోన్"],
  guard: ["guard", "security", "watchman", "गार्ड", "चौकीदार", "ಗಾರ್ಡ್", "ಸೆಕ್ಯುರಿಟಿ", "গার্ড", "সিকিউরিটি"],
  dog: ["dog", "कुत्ता", "ನಾಯಿ", "কুকুর", "நாய்", "కుక్క"],
  shoes: ["shoes", "chappal", "slippers", "जूते", "चप्पल", "ಚಪ್ಪಲಿ", "জুতো"],
};

/** Which house rule is the visitor asking about? Topic matches count most, shared words help. */
export function matchRule(home: Pick<Home, "rules">, text: string): number {
  // English words match on a word boundary ("ring" must not match "bring"); Indic words by substring.
  const has = (l: string, w: string) => (/^[a-z ]+$/.test(w) ? new RegExp(`\\b${w}`).test(l) : l.includes(w));
  const topicsIn = (t: string) => {
    const l = t.toLowerCase();
    return new Set(Object.entries(RULE_TOPICS).filter(([, ws]) => ws.some((w) => has(l, w))).map(([k]) => k));
  };
  const asked = topicsIn(text);
  const askedWords = new Set(words(text).filter((w) => w.length > 3));
  let best = -1;
  let bestScore = 0;
  home.rules.forEach((r, i) => {
    const all = Object.values(r.text).join(" ");
    let score = 0;
    for (const t of topicsIn(all)) if (asked.has(t)) score += 3;
    for (const w of words(all)) if (w.length > 3 && askedWords.has(w)) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return bestScore >= 3 ? best : -1;
}

function heuristicAnswer(home: Home, text: string, ctx: AskContext): AskResult {
  const i = matchStep(home, text);
  if (i >= 0) {
    const next = home.steps[i + 1];
    if (next) return { unsure: false, atStep: i, answerEn: next.text["en-IN"] ?? "" };
    const d = home.door;
    return {
      unsure: false,
      atStep: i,
      answerEn: `You are here. ${[d.gate, d.floor, d.flat && `flat ${d.flat}`].filter(Boolean).join(", ")}. ${d.notes}`.trim(),
    };
  }
  const r = matchRule(home, text);
  if (r >= 0) {
    const rule = home.rules[r];
    const answerEn = rule.text["en-IN"] ?? "";
    if (answerEn) return { unsure: false, answerEn, ruleId: rule.id };
  }
  const lower = text.toLowerCase();
  if (VAGUE.some((v) => lower.includes(v))) return { unsure: false, clarify: clarifyPair(home, ctx) };
  return { unsure: true };
}

// ------------------------------------------------------------------ arrival rule checks

const CANNED_CHECKS: Record<string, string> = {
  "rule-parcel": "Where will you keep the parcel?",
  "rule-bell": "What should you do after 9 pm instead of ringing the bell?",
};

export async function checkQuestion(rule: Rule): Promise<string> {
  const en = rule.text["en-IN"] ?? "";
  return tryLive(
    "checkQuestion",
    async () => {
      const r = await chatJson<{ question: string }>(
        [
          {
            role: "system",
            content:
              'Write ONE short, simple question (max 10 words) that checks a visitor understood this house rule. The answer must be in the rule. Return ONLY JSON: {"question":""}',
          },
          { role: "user", content: en },
        ],
        (x) => (typeof (x as { question?: unknown })?.question === "string" ? null : "question must be a string"),
        { maxTokens: 120 },
      );
      return r.question;
    },
    () => CANNED_CHECKS[rule.id] ?? "In your own words, what should you do here?",
  );
}

export interface JudgeResult {
  understood: boolean;
  simplerEn?: string;
}

const STOP = new Set(["the", "a", "an", "to", "it", "is", "do", "not", "and", "or", "of", "at", "in", "on", "please", "you", "your", "i", "will", "with"]);
// \p{M} keeps Indic vowel signs and viramas, so "पार्सल" stays one word instead of fragments.
const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

export async function judgeAnswer(rule: Rule, question: string, answerEn: string, answerOrig: string): Promise<JudgeResult> {
  const en = rule.text["en-IN"] ?? "";
  return tryLive(
    "judgeAnswer",
    async () => {
      const r = await chatJson<{ understood: boolean; simpler: string }>(
        [
          {
            role: "system",
            content:
              'A visitor was asked a question to check they understood a house rule. Decide if their answer shows they understood. Be lenient with wording, language mixing and short answers. Return ONLY JSON: {"understood": true|false, "simpler": "<the rule rephrased in very simple English, max 12 words>"}',
          },
          { role: "user", content: `RULE: ${en}\nQUESTION: ${question}\nANSWER: ${answerEn}` },
        ],
        (x) => (typeof (x as { understood?: unknown })?.understood === "boolean" ? null : "understood must be boolean"),
        { maxTokens: 150 },
      );
      return { understood: r.understood, simplerEn: r.simpler };
    },
    () => {
      // Overlap between the rule and the answer (in English and the visitor's own words, across scripts).
      const ruleAll = Object.values(rule.text).join(" ");
      const ruleWords = new Set([...words(en), ...words(ruleAll)]);
      const ans = [...words(answerEn), ...words(answerOrig)];
      const hits = ans.filter((w) => ruleWords.has(w) || [...ruleWords].some((r) => r.length > 3 && (r.includes(w) || w.includes(r))));
      const concept = [...conceptsIn(answerEn + " " + answerOrig)].some((c) => conceptsIn(ruleAll).has(c));
      const guard = /guard|গার্ড|गार्ड|ಗಾರ್ಡ್|security|সিকিউরিটি|watchman|चौकीदार/i.test(answerEn + answerOrig) && /guard|गार्ड|ಗಾರ್ಡ್|গার্ড/i.test(ruleAll);
      return { understood: hits.length >= 1 || concept || guard, simplerEn: en.split(/[.!]/)[0] };
    },
  );
}
