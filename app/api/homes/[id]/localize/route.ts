import { getHome } from "@/lib/store";
import { ensureLocalized } from "@/lib/localize";
import { toPublicHome } from "@/lib/types";
import { isLangCode } from "@/lib/languages";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Pre-translate everything a visitor will hear, cached server-side per language. */
export const GET = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const lang = new URL(req.url).searchParams.get("lang");
  if (!isLangCode(lang)) return fail(400, "Unknown language.");
  const home = await getHome(params.id);
  if (!home) return fail(404, "This Raasta link was not found.");
  const loc = await ensureLocalized(home, lang);
  return ok({ home: toPublicHome(loc) });
});
