import { normalizePhone, sendOtp } from "@/lib/account";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Owner login, step 1: send a one-time code. This build has no SMS provider, so the code is
 * returned as `mockCode` and shown on screen. */
export const POST = safe(async (req: Request) => {
  const b = (await req.json().catch(() => ({}))) as { phone?: string };
  const phone = normalizePhone(b.phone);
  if (!phone) return fail(400, "Enter a 10-digit Indian mobile number.");
  const r = await sendOtp(phone);
  if (!r.ok) return fail(429, "Too many codes. Try again in 10 minutes.");
  return ok({ mockCode: r.mockCode, expiresInSec: r.expiresInSec, mock: true });
});
