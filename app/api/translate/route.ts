import { translate } from "@/lib/sarvam";
import { isLangCode } from "@/lib/languages";
import { fail, ok } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Translate a small batch of strings. Falls back to the original text per item on error. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { texts?: string[]; source?: string; target?: string };
  if (!Array.isArray(b.texts) || !isLangCode(b.target)) return fail(400, "Bad request.");
  const source = b.source === "auto" || !isLangCode(b.source) ? "auto" : b.source;
  const texts = await Promise.all(
    b.texts.slice(0, 20).map((t) => translate(String(t).slice(0, 1800), source, b.target as never).catch(() => String(t))),
  );
  return ok({ texts });
}
