import { getHome } from "@/lib/store";
import { matchStep } from "@/lib/ai";
import { translate } from "@/lib/sarvam";
import { isLangCode } from "@/lib/languages";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GPS is off: "Which landmark can you see?" -> the step to continue from. */
export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const b = (await req.json().catch(() => ({}))) as { text?: string; lang?: string };
  if (!b.text?.trim() || !isLangCode(b.lang)) return fail(400, "Please say it again.");
  const home = await getHome(params.id);
  if (!home) return fail(404, "Not found.");
  let i = matchStep(home, b.text);
  if (i < 0 && b.lang !== "en-IN") {
    const en = await translate(b.text, b.lang, "en-IN").catch(() => "");
    if (en) i = matchStep(home, en, b.text);
  }
  return ok({ atStep: i >= 0 ? i : null });
});
