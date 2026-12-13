"use client";
// The owner's phone-login session on this device, and syncing homes with the account.
import { getJSON, postJSON } from "./api";
import { rememberHome, savedHomes, type SavedHome } from "./owner";

const KEY = "raasta:session";
const HEADER = "x-raasta-session";
export interface Session { token: string; masked: string }

export function session(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return s && typeof s.token === "string" ? s : null;
  } catch {
    return null;
  }
}
const auth = (s: Session) => ({ [HEADER]: s.token });

export const requestOtp = (phone: string) =>
  postJSON<{ mockCode: string; expiresInSec: number; mock: boolean }>("/api/auth/otp", { phone }, 10000);

/** Verifies the code, keeps the session, saves this phone's homes to the account and brings the
 * account's homes onto this phone. */
export async function verifyOtp(phone: string, code: string) {
  const r = await postJSON<{ token: string; masked: string }>("/api/auth/verify", { phone, code }, 10000);
  if (!r.ok) return r;
  const s = { token: r.token, masked: r.masked };
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: session lasts this page */ }
  for (const h of savedHomes()) await postJSON("/api/auth/homes", { id: h.id, key: h.key }, 8000, auth(s));
  await syncHomes(s);
  return r;
}

export async function syncHomes(s = session()): Promise<SavedHome[]> {
  if (!s) return savedHomes();
  const r = await getJSON<{ homes: SavedHome[] }>("/api/auth/homes", 8000, auth(s));
  if (!r.ok) {
    if (/log in/i.test(r.error)) logoutLocal(); // expired session
    return savedHomes();
  }
  for (const h of [...r.homes].reverse()) rememberHome(h, false);
  return savedHomes();
}

export async function linkHome(h: SavedHome, s = session()) {
  if (!s) return false;
  const r = await postJSON("/api/auth/homes", { id: h.id, key: h.key }, 8000, auth(s));
  return r.ok;
}

function logoutLocal() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
export async function logout() {
  const s = session();
  logoutLocal();
  if (s) await postJSON("/api/auth/logout", {}, 5000, auth(s));
}
