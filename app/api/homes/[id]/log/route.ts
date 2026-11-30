import { appendLog, getHome, newId } from "@/lib/store";
import { isLangCode } from "@/lib/languages";
import type { VisitorLogEntry } from "@/lib/types";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

const EVENTS = new Set(["opened", "arrived", "rule_check"]);

export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const b = (await req.json().catch(() => ({}))) as Partial<VisitorLogEntry> & { visitorId?: string };
  if (!b.event || !EVENTS.has(b.event) || !isLangCode(b.visitorLang)) return fail(400, "Bad log entry.");
  const entry: VisitorLogEntry = {
    id: `${b.visitorId ?? "v"}-${newId(5)}`,
    at: new Date().toISOString(),
    visitorLang: b.visitorLang,
    mode: b.mode === "emergency" ? "emergency" : "normal",
    event: b.event,
    ruleId: b.ruleId,
    result: b.result === "understood" || b.result === "not_confirmed" ? b.result : undefined,
  };
  const home = await getHome(params.id);
  if (!home) return fail(404, "Not found.");
  // One "opened" per visitor session is enough.
  if (entry.event === "opened" && home.visitorLog.some((v) => v.event === "opened" && v.id.startsWith(`${b.visitorId}-`))) return ok({});
  await appendLog(params.id, entry);
  return ok({});
});
