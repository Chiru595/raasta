// Owner accounts: log in with a phone number and a one-time code, so an owner's homes (and their
// private owner keys) follow them to any phone. Phone numbers are never stored: every key is a
// salted SHA-256 of the number. In this build the code is a MOCK OTP returned to the screen; with
// an SMS provider configured, sendOtp() would text it and the API would stop returning it.
import crypto from "crypto";
import { kv } from "./kv";

const OTP_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_TRIES = 5;
const MAX_SENDS_PER_10_MIN = 5;
export const SESSION_HEADER = "x-raasta-session";

/** "98450 12345", "+91-9845012345", "09845012345" → "9845012345"; anything else → null. */
export function normalizePhone(input: unknown): string | null {
  if (typeof input !== "string") return null;
  let d = input.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

export const maskPhone = (p: string) => `•••••• ${p.slice(-4)}`;

const salt = () => process.env.RAASTA_SECRET || "raasta-v1";
const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const phoneId = (phone: string) => sha(`${salt()}:phone:${phone}`).slice(0, 32);

interface OtpRecord { hash: string; exp: number; tries: number }
interface Session { pid: string; masked: string; exp: number }
interface Account { homes: string[] }

export type OtpResult = { ok: true; mockCode: string; expiresInSec: number } | { ok: false; reason: "rate" };

export async function sendOtp(phone: string): Promise<OtpResult> {
  const pid = phoneId(phone);
  if ((await kv().incr(`otpsend:${pid}`, 600)) > MAX_SENDS_PER_10_MIN) return { ok: false, reason: "rate" };
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await kv().setJSON(`otp:${pid}`, { hash: sha(`${pid}:${code}`), exp: Date.now() + OTP_TTL_MS, tries: 0 } satisfies OtpRecord);
  // Production: send `code` by SMS here (e.g. MSG91 / Firebase, DLT-registered template).
  return { ok: true, mockCode: code, expiresInSec: OTP_TTL_MS / 1000 };
}

export type VerifyResult = { ok: true; token: string; masked: string } | { ok: false; reason: "wrong" | "expired" | "locked" };

export async function verifyOtp(phone: string, code: unknown): Promise<VerifyResult> {
  const pid = phoneId(phone);
  const rec = await kv().getJSON<OtpRecord>(`otp:${pid}`);
  if (!rec || rec.exp < Date.now()) return { ok: false, reason: "expired" };
  if (rec.tries >= MAX_TRIES) return { ok: false, reason: "locked" };
  const given = typeof code === "string" ? code.replace(/\D/g, "") : "";
  const a = Buffer.from(rec.hash), b = Buffer.from(sha(`${pid}:${given}`));
  if (given.length !== 6 || !crypto.timingSafeEqual(a, b)) {
    rec.tries++;
    await kv().setJSON(`otp:${pid}`, rec);
    return { ok: false, reason: rec.tries >= MAX_TRIES ? "locked" : "wrong" };
  }
  await kv().del(`otp:${pid}`); // one use only
  const token = crypto.randomBytes(24).toString("base64url");
  const masked = maskPhone(phone);
  await kv().setJSON(`sess:${sha(token)}`, { pid, masked, exp: Date.now() + SESSION_TTL_MS } satisfies Session);
  return { ok: true, token, masked };
}

/** The session behind a request's token, or null. Only a hash of the token is stored. */
export async function sessionFrom(req: Request): Promise<Session | null> {
  const token = req.headers.get(SESSION_HEADER);
  if (!token || token.length > 100) return null;
  const s = await kv().getJSON<Session>(`sess:${sha(token)}`);
  return s && s.exp > Date.now() ? s : null;
}

export async function endSession(req: Request) {
  const token = req.headers.get(SESSION_HEADER);
  if (token) await kv().del(`sess:${sha(token)}`);
}

export async function accountHomes(pid: string): Promise<string[]> {
  return (await kv().getJSON<Account>(`acct:${pid}`))?.homes ?? [];
}

export async function linkHomeToAccount(pid: string, homeId: string) {
  const homes = await accountHomes(pid);
  if (homes.includes(homeId)) return;
  await kv().setJSON(`acct:${pid}`, { homes: [homeId, ...homes].slice(0, 20) } satisfies Account);
}

export async function unlinkHome(pid: string, homeId: string) {
  const homes = await accountHomes(pid);
  await kv().setJSON(`acct:${pid}`, { homes: homes.filter((h) => h !== homeId) } satisfies Account);
}
