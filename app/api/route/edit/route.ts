import { applyEdit, type RouteDraft } from "@/lib/ai";
import { isLangCode } from "@/lib/languages";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

export const POST = safe(async (req: Request) => {
  const b = (await req.json().catch(() => ({}))) as { draft?: RouteDraft; instruction?: string; lang?: string };
  if (!b.draft?.steps?.length || !b.instruction?.trim() || !isLangCode(b.lang)) return fail(400, "Nothing to change.");
  const r = await applyEdit(b.draft, b.instruction, b.lang);
  // Keep each step's audio span from the original recording.
  r.steps.forEach((s, i) => {
    const prev = b.draft!.steps[i];
    if (prev) Object.assign(s, { audio: prev.audio, audioStart: prev.audioStart, audioEnd: prev.audioEnd });
  });
  return ok({ draft: { steps: r.steps, door: r.door }, changed: r.changed });
});
