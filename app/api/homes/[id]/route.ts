import { getHome } from "@/lib/store";
import { toPublicHome } from "@/lib/types";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = safe(async (_req: Request, { params }: { params: { id: string } }) => {
  const home = await getHome(params.id);
  if (!home) return fail(404, "This Raasta link was not found.");
  return ok({ home: toPublicHome(home) });
});
