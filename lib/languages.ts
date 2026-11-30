// Languages supported end to end (Sarvam STT saaras:v4, translate mayura:v1, TTS bulbul:v3).
export const LANGS = [
  { code: "hi-IN", name: "Hindi", native: "हिन्दी" },
  { code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "bn-IN", name: "Bengali", native: "বাংলা" },
  { code: "ta-IN", name: "Tamil", native: "தமிழ்" },
  { code: "te-IN", name: "Telugu", native: "తెలుగు" },
  { code: "mr-IN", name: "Marathi", native: "मराठी" },
  { code: "ml-IN", name: "Malayalam", native: "മലയാളം" },
  { code: "gu-IN", name: "Gujarati", native: "ગુજરાતી" },
  { code: "od-IN", name: "Odia", native: "ଓଡ଼ିଆ" },
  { code: "pa-IN", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "en-IN", name: "English", native: "English" },
] as const;

export type LangCode = (typeof LANGS)[number]["code"];

export const LANG_CODES = LANGS.map((l) => l.code) as LangCode[];

export function isLangCode(x: unknown): x is LangCode {
  return typeof x === "string" && (LANG_CODES as string[]).includes(x);
}

export function langInfo(code: LangCode) {
  return LANGS.find((l) => l.code === code)!;
}

/**
 * Languages Sarvam can transcribe but we can't fully serve (no TTS / translate).
 * They fall back to a close supported language. The chain ends at Hindi.
 */
const FALLBACKS: Record<string, { to: LangCode; name: string }> = {
  "as-IN": { to: "bn-IN", name: "Assamese" },
  "ne-IN": { to: "hi-IN", name: "Nepali" },
  "mai-IN": { to: "hi-IN", name: "Maithili" },
  "ur-IN": { to: "hi-IN", name: "Urdu" },
  "kok-IN": { to: "mr-IN", name: "Konkani" },
  "doi-IN": { to: "hi-IN", name: "Dogri" },
  "sd-IN": { to: "hi-IN", name: "Sindhi" },
  "ks-IN": { to: "hi-IN", name: "Kashmiri" },
  "sa-IN": { to: "hi-IN", name: "Sanskrit" },
  "brx-IN": { to: "hi-IN", name: "Bodo" },
  "mni-IN": { to: "bn-IN", name: "Manipuri" },
  "sat-IN": { to: "hi-IN", name: "Santali" },
};

/** Map any detected code to a supported one, reporting the fallback when one is used. */
export function resolveLang(detected: string | null | undefined): {
  code: LangCode;
  fellBackFrom?: string;
} {
  if (isLangCode(detected)) return { code: detected };
  if (detected && FALLBACKS[detected]) {
    return { code: FALLBACKS[detected].to, fellBackFrom: FALLBACKS[detected].name };
  }
  return { code: "hi-IN", fellBackFrom: detected ?? undefined };
}

/** Spoken names for each language (English, native script, and common romanised forms). */
const NAME_ALIASES: Record<LangCode, string[]> = {
  "hi-IN": ["hindi", "हिन्दी", "हिंदी"],
  "kn-IN": ["kannada", "kannad", "ಕನ್ನಡ"],
  "bn-IN": ["bengali", "bangla", "bengoli", "বাংলা", "বাঙালি"],
  "ta-IN": ["tamil", "thamizh", "தமிழ்"],
  "te-IN": ["telugu", "తెలుగు"],
  "mr-IN": ["marathi", "मराठी"],
  "ml-IN": ["malayalam", "മലയാളം"],
  "gu-IN": ["gujarati", "ગુજરાતી"],
  "od-IN": ["odia", "oriya", "ଓଡ଼ିଆ"],
  "pa-IN": ["punjabi", "panjabi", "ਪੰਜਾਬੀ"],
  "en-IN": ["english", "angrezi", "इंग्लिश", "अंग्रेजी"],
};

/** If the utterance names a language ("Bangla", "हिंदी में"), return it. */
export function languageNamedIn(utterance: string): LangCode | null {
  const u = utterance.toLowerCase();
  for (const code of LANG_CODES) {
    if (NAME_ALIASES[code].some((a) => u.includes(a.toLowerCase()))) return code;
  }
  return null;
}

/** BCP-47 tag for the browser's speechSynthesis. Sarvam uses od-IN, browsers use or-IN. */
export function browserLang(code: LangCode): string {
  return code === "od-IN" ? "or-IN" : code;
}
