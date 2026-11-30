import { newId, updateHome } from "@/lib/store";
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
  const home = await updateHome(params.id, (h) => {
    // One "opened" per visitor session is enough.
    if (entry.event === "opened" && h.visitorLog.some((v) => v.event === "opened" && v.id.startsWith(`${b.visitorId}-`))) return;
    h.visitorLog.push(entry);
    if (h.visitorLog.length > 300) h.visitorLog = h.visitorLog.slice(-300);
  });
  if (!home) return fail(404, "Not found.");
  return ok({});
});
