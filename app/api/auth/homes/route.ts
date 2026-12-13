import { accountHomes, linkHomeToAccount, sessionFrom, unlinkHome } from "@/lib/account";
import { getHome } from "@/lib/store";
import { ownerKeyOk } from "@/lib/owner";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";
const LOGIN = "Log in with your phone number first.";

/** The logged-in owner's homes, with their owner keys, so any phone can open the dashboards. */
export const GET = safe(async (req: Request) => {
  const s = await sessionFrom(req);
  if (!s) return fail(401, LOGIN);
  const homes = [];
  for (const id of await accountHomes(s.pid)) {
    const h = await getHome(id);
    if (h) homes.push({ id: h.id, label: h.label, key: h.ownerKey ?? "" });
  }
  return ok({ masked: s.masked, homes });
});

/** Save a home to the account. Proving ownership needs the home's owner key. */
export const POST = safe(async (req: Request) => {
  const s = await sessionFrom(req);
  if (!s) return fail(401, LOGIN);
  const b = (await req.json().catch(() => ({}))) as { id?: string; key?: string };
  const h = typeof b.id === "string" ? await getHome(b.id) : null;
  if (!h) return fail(404, "Home not found.");
  if (h.isDemo) return fail(400, "The demo home can't be saved to an account.");
  if (!ownerKeyOk(h, b.key)) return fail(403, "That owner link isn't valid for this home.");
  await linkHomeToAccount(s.pid, h.id);
  return ok({ id: h.id });
});

export const DELETE = safe(async (req: Request) => {
  const s = await sessionFrom(req);
  if (!s) return fail(401, LOGIN);
  const id = new URL(req.url).searchParams.get("id");
  if (id) await unlinkHome(s.pid, id);
  return ok({});
});
