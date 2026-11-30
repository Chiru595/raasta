import { getHome } from "@/lib/store";
import { checkQuestion } from "@/lib/ai";
import { translate } from "@/lib/sarvam";
import { isLangCode, type LangCode } from "@/lib/languages";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

// Pre-translated check questions for the seeded demo rules (no API needed).
const CANNED: Record<string, Partial<Record<LangCode, string>>> = {
  "rule-parcel": {
    "en-IN": "Where will you keep the parcel?",
    "bn-IN": "পার্সেলটা কোথায় রাখবেন?",
    "hi-IN": "पार्सल कहाँ रखेंगे?",
    "kn-IN": "ಪಾರ್ಸೆಲ್ ಅನ್ನು ಎಲ್ಲಿ ಇಡುತ್ತೀರಿ?",
  },
};

/** One short spoken check question for an important rule, in the visitor's language. */
export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const b = (await req.json().catch(() => ({}))) as { ruleId?: string; lang?: string };
  if (!isLangCode(b.lang)) return fail(400, "Bad language.");
  const home = await getHome(params.id);
  const rule = home?.rules.find((r) => r.id === b.ruleId);
  if (!home || !rule) return fail(404, "Rule not found.");
  const canned = CANNED[rule.id];
  const questionEn = canned?.["en-IN"] ?? (await checkQuestion(rule));
  const question = canned?.[b.lang] ?? (b.lang === "en-IN" ? questionEn : await translate(questionEn, "en-IN", b.lang).catch(() => questionEn));
  return ok({ question, questionEn });
});
