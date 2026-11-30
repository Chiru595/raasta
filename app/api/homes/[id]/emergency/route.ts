import { updateHome } from "@/lib/store";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Owner starts or stops emergency mode. */
export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const body = (await req.json().catch(() => ({}))) as { active?: boolean };
  const active = body.active !== false;
  const home = await updateHome(params.id, (h) => {
    h.emergency = active ? { active: true, startedAt: new Date().toISOString() } : { active: false };
  });
  if (!home) return fail(404, "Home not found.");
  return ok({ emergency: home.emergency });
});
