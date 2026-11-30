import { getHome, setEmergency } from "@/lib/store";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Owner starts or stops emergency mode. */
export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const body = (await req.json().catch(() => ({}))) as { active?: boolean };
  const active = body.active !== false;
  if (!(await getHome(params.id))) return fail(404, "Home not found.");
  const emergency = active ? { active: true, startedAt: new Date().toISOString() } : { active: false };
  await setEmergency(params.id, emergency);
  return ok({ emergency });
});
