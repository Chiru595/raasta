import { getHome, setEmergency } from "@/lib/store";
import { OWNER_ONLY, ownerKeyFrom, ownerKeyOk } from "@/lib/owner";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Owner starts or stops emergency mode. */
export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const body = (await req.json().catch(() => ({}))) as { active?: boolean };
  const active = body.active !== false;
  const home = await getHome(params.id);
  if (!home) return fail(404, "Home not found.");
  if (!ownerKeyOk(home, ownerKeyFrom(req))) return fail(403, OWNER_ONLY);
  const emergency = active ? { active: true, startedAt: new Date().toISOString() } : { active: false };
  await setEmergency(params.id, emergency);
  return ok({ emergency });
});
