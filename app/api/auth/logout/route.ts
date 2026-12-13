import { endSession } from "@/lib/account";
import { ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

export const POST = safe(async (req: Request) => {
  await endSession(req);
  return ok({});
});
