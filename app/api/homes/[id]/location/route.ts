import { getEmergency, getHome, setEmergency } from "@/lib/store";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Emergency visitor reports distance once within 200 m; the owner dashboard shows it. */
export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const b = (await req.json().catch(() => ({}))) as { distanceM?: number };
  const d = Number(b.distanceM);
  if (!Number.isFinite(d) || d < 0) return fail(400, "Bad distance.");
  if (!(await getHome(params.id))) return fail(404, "Not found.");
  const e = await getEmergency(params.id);
  if (e.active && d <= 200) {
    e.near = { distanceM: Math.round(d), at: new Date().toISOString() };
    await setEmergency(params.id, e);
  }
  return ok({ near: e.near ?? null });
});
