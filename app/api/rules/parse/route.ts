import { parseRules } from "@/lib/ai";
import { isLangCode } from "@/lib/languages";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

export const POST = safe(async (req: Request) => {
  const b = (await req.json().catch(() => ({}))) as { transcript?: string; lang?: string; audio?: string };
  if (!b.transcript?.trim() || !isLangCode(b.lang)) return fail(400, "Nothing to process.");
  const rules = await parseRules(b.transcript, b.lang);
  if (b.audio) rules.forEach((r) => (r.audio = b.audio));
  return ok({ rules });
});
