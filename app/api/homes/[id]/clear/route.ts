import { clearHistory, getHome } from "@/lib/store";
import { OWNER_ONLY, ownerKeyFrom, ownerKeyOk } from "@/lib/owner";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Owner clears visitor messages, the visitor log and emergency state. */
export const POST = safe(async (req: Request, { params }: { params: { id: string } }) => {
  const home = await getHome(params.id);
  if (!home) return fail(404, "Home not found.");
  if (!ownerKeyOk(home, ownerKeyFrom(req))) return fail(403, OWNER_ONLY);
  await clearHistory(params.id);
  return ok({});
});
