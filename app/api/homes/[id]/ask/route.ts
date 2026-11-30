import { getHome } from "@/lib/store";
import { answerQuestion } from "@/lib/ai";
import { translate } from "@/lib/sarvam";
import { isLangCode, type LangCode } from "@/lib/languages";
import { t } from "@/lib/i18n";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

async function toVisitor(en: string, lang: LangCode) {
  return lang === "en-IN" ? en : translate(en, "en-IN", lang).catch(() => en);
}

/**
 * Visitor asks a question by voice. The LLM sees ONLY the owner's steps, door details,
 * the question (in English) and the visitor's distance/bearing to the pin.
 */
export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const b = (await req.json().catch(() => ({}))) as {
    text?: string;
    lang?: string;
    distanceM?: number | null;
    bearing?: string | null;
    currentStep?: number;
  };
  if (!b.text?.trim() || !isLangCode(b.lang)) return fail(400, "Please ask again.");
  const lang = b.lang;
  const home = await getHome(params.id);
  if (!home) return fail(404, "Not found.");

  const questionEn = lang === "en-IN" ? b.text : await translate(b.text, lang, "en-IN").catch(() => b.text!);
  const r = await answerQuestion(home, questionEn, b.text, {
    distanceM: b.distanceM ?? null,
    bearing: b.bearing ?? null,
    currentStep: b.currentStep ?? 0,
  });

  if (r.clarify) {
    const [a, c] = r.clarify;
    const local = t(lang, "clarify", { a, b: c });
    const text = local.includes("{") || (lang !== "en-IN" && local === t("en-IN", "clarify", { a, b: c }))
      ? await toVisitor(`Are you at the ${a} or at the ${c}?`, lang)
      : local;
    return ok({ unsure: false, clarify: text, options: r.clarify });
  }
  if (r.unsure || !r.answerEn) return ok({ unsure: true });

  // Prefer the already-translated step text (no API call) when the answer is "the next step".
  let answer: string | undefined;
  if (typeof r.atStep === "number") {
    const next = home.steps[r.atStep + 1];
    if (next && next.text["en-IN"] === r.answerEn && next.text[lang]) answer = next.text[lang];
    if (!next && home.doorText?.[lang] && r.answerEn.startsWith("You are here")) answer = home.doorText[lang];
  }
  answer = answer ?? (await toVisitor(r.answerEn, lang));
  return ok({ unsure: false, answer, answerEn: r.answerEn, atStep: r.atStep ?? null });
});
