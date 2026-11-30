import { getHome } from "@/lib/store";
import { judgeAnswer } from "@/lib/ai";
import { translate } from "@/lib/sarvam";
import { isLangCode } from "@/lib/languages";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Did the visitor's spoken answer show they understood the rule? If not, a simpler wording. */
export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const b = (await req.json().catch(() => ({}))) as { ruleId?: string; lang?: string; question?: string; answer?: string };
  if (!isLangCode(b.lang) || !b.answer?.trim()) return fail(400, "Please answer again.");
  const lang = b.lang;
  const home = await getHome(params.id);
  const rule = home?.rules.find((r) => r.id === b.ruleId);
  if (!home || !rule) return fail(404, "Rule not found.");
  const answerEn = lang === "en-IN" ? b.answer : await translate(b.answer, lang, "en-IN").catch(() => b.answer!);
  const r = await judgeAnswer(rule, b.question ?? "", answerEn, b.answer);
  let simpler: string | undefined;
  if (!r.understood) {
    simpler =
      r.simplerEn && r.simplerEn !== rule.text["en-IN"]?.split(/[.!]/)[0]
        ? await translate(r.simplerEn, "en-IN", lang).catch(() => rule.text[lang] ?? r.simplerEn)
        : rule.text[lang] ?? rule.text["en-IN"];
  }
  return ok({ understood: r.understood, simpler });
});
