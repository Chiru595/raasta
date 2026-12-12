import { getHome } from "@/lib/store";
import { toOwnerHome } from "@/lib/types";
import { OWNER_ONLY, ownerKeyFrom, ownerKeyOk } from "@/lib/owner";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Full home for the owner dashboard (polled for relay, visitor log and emergency). */
export const GET = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const home = await getHome(params.id);
  if (!home) return fail(404, "Home not found.");
  if (!ownerKeyOk(home, ownerKeyFrom(req))) return fail(403, OWNER_ONLY);
  return ok({ home: toOwnerHome(home) });
});
