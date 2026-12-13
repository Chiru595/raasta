import { normalizePhone, verifyOtp } from "@/lib/account";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

const MSG = {
  wrong: "That code isn't right. Check it and try again.",
  expired: "That code has expired. Ask for a new one.",
  locked: "Too many wrong tries. Ask for a new code.",
} as const;

/** Owner login, step 2: check the code and start a 30-day session. */
export const POST = safe(async (req: Request) => {
  const b = (await req.json().catch(() => ({}))) as { phone?: string; code?: string };
  const phone = normalizePhone(b.phone);
  if (!phone) return fail(400, "Enter a 10-digit Indian mobile number.");
  const r = await verifyOtp(phone, b.code);
  if (!r.ok) return fail(r.reason === "wrong" ? 401 : 429, MSG[r.reason], { reason: r.reason });
  return ok({ token: r.token, masked: r.masked });
});
