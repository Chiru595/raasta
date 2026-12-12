import { appendRelay, getHome, newId } from "@/lib/store";
import { translate } from "@/lib/sarvam";
import { isLangCode } from "@/lib/languages";
import { OWNER_ONLY, ownerKeyFrom, ownerKeyOk } from "@/lib/owner";
import type { RelayMessage } from "@/lib/types";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

const VISITOR_ID = /^[a-z0-9-]{6,40}$/;

/** Visitor polls their own thread (every 3 s). */
export const GET = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const visitorId = new URL(req.url).searchParams.get("visitorId") ?? "";
  if (!VISITOR_ID.test(visitorId)) return fail(400, "Bad visitor.");
  const home = await getHome(params.id);
  if (!home) return fail(404, "Not found.");
  return ok({ messages: home.relay.filter((m) => m.visitorId === visitorId) });
});

/**
 * Push-to-talk message in either direction. Visitor -> owner is translated into the
 * owner's language; owner -> visitor into the visitor's language of that thread.
 */
export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const b = (await req.json().catch(() => ({}))) as {
    visitorId?: string;
    from?: "visitor" | "owner";
    kind?: "question" | "talk";
    lang?: string;
    text?: string;
    audio?: string;
  };
  const text = b.text?.trim().slice(0, 1000);
  if (!text || !b.visitorId || !VISITOR_ID.test(b.visitorId)) return fail(400, "Nothing to send.");
  const home = await getHome(params.id);
  if (!home) return fail(404, "Not found.");

  const from = b.from === "owner" ? "owner" : "visitor";
  // Only the owner may speak as the owner.
  if (from === "owner" && !ownerKeyOk(home, ownerKeyFrom(req))) return fail(403, OWNER_ONLY);
  const thread = home.relay.filter((m) => m.visitorId === b.visitorId);
  const visitorLang = isLangCode(b.lang) && from === "visitor" ? b.lang : thread[thread.length - 1]?.visitorLang;
  if (!visitorLang) return fail(400, "Unknown visitor language.");

  const msg: RelayMessage = {
    id: newId(10),
    visitorId: b.visitorId,
    from,
    kind: b.kind === "question" ? "question" : "talk",
    createdAt: new Date().toISOString(),
    visitorLang,
    text,
    textOwner: from === "owner" ? text : await translate(text, visitorLang, home.ownerLang).catch(() => text),
    textVisitor: from === "visitor" ? text : await translate(text, home.ownerLang, visitorLang).catch(() => text),
    audio: b.audio && /^[a-z0-9_-]+\.wav$/.test(b.audio) ? b.audio : undefined,
  };
  await appendRelay(params.id, msg);
  return ok({ message: msg });
});
