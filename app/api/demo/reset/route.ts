import { resetDemoHome } from "@/lib/store";
import { ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

export const POST = safe(async () => {
  const home = await resetDemoHome();
  return ok({ id: home.id });
});
