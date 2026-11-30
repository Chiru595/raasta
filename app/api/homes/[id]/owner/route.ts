import { getHome } from "@/lib/store";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Full home for the owner dashboard (polled for relay, visitor log and emergency). */
export const GET = safe(async (_req: Request, { params }: { params: { id: string } }) => {
  const home = await getHome(params.id);
  if (!home) return fail(404, "Home not found.");
  return ok({ home });
});
