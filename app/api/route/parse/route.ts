import { parseRoute } from "@/lib/ai";
import { isLangCode } from "@/lib/languages";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Owner transcript -> structured steps + door. Locates each step's span in the recording. */
export const POST = safe(async (req: Request) => {
  const b = (await req.json().catch(() => ({}))) as { transcript?: string; lang?: string; audio?: string; durationSec?: number };
  if (!b.transcript?.trim() || !isLangCode(b.lang)) return fail(400, "Nothing to process.");
  const draft = await parseRoute(b.transcript, b.lang);
  if (b.audio && b.durationSec) {
    const t = b.transcript;
    let cursor = 0;
    draft.steps.forEach((s, i) => {
      const probe = (s.quote ?? s.text[b.lang as never] ?? "").slice(0, 24);
      let at = probe ? t.indexOf(probe, cursor) : -1;
      if (at < 0) at = Math.round((i / draft.steps.length) * t.length);
      s.audio = b.audio;
      s.audioStart = Math.max(0, (at / t.length) * b.durationSec! - 0.3);
      cursor = at + 1;
    });
    draft.steps.forEach((s, i) => {
      s.audioEnd = i < draft.steps.length - 1 ? draft.steps[i + 1].audioStart : b.durationSec;
    });
  }
  return ok({ draft });
});
