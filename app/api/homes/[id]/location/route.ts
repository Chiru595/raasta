import { updateHome } from "@/lib/store";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Emergency visitor reports distance once within 200 m; the owner dashboard shows it. */
export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const b = (await req.json().catch(() => ({}))) as { distanceM?: number };
  const d = Number(b.distanceM);
  if (!Number.isFinite(d) || d < 0) return fail(400, "Bad distance.");
  const home = await updateHome(params.id, (h) => {
    if (h.emergency.active && d <= 200) h.emergency.near = { distanceM: Math.round(d), at: new Date().toISOString() };
  });
  if (!home) return fail(404, "Not found.");
  return ok({ near: home.emergency.near ?? null });
});
