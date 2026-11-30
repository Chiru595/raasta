import { clearHistory, getHome } from "@/lib/store";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Owner clears visitor messages, the visitor log and emergency state. */
export const POST = safe(async (_req: Request, { params }: { params: { id: string } }) => {
  if (!(await getHome(params.id))) return fail(404, "Home not found.");
  await clearHistory(params.id);
  return ok({});
});
