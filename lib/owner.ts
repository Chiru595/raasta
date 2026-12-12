// Owner access. The visitor link (/r/<id>) is meant to be shared widely, so it must not also
// open the owner's dashboard. Each home gets a private owner key at creation; owner-only
// actions (reading visitor messages, replying, emergency, clearing history) require it.
import crypto from "crypto";
import type { Home } from "./types";

export const OWNER_HEADER = "x-raasta-owner-key";

/** True if `key` unlocks this home's owner actions. The demo home and homes saved before
 * owner keys existed (no ownerKey) stay open so existing links keep working. */
export function ownerKeyOk(home: Pick<Home, "isDemo" | "ownerKey">, key: string | null | undefined): boolean {
  if (home.isDemo || !home.ownerKey) return true;
  if (!key) return false;
  const a = Buffer.from(home.ownerKey);
  const b = Buffer.from(key);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function ownerKeyFrom(req: Request): string | null {
  return req.headers.get(OWNER_HEADER) ?? new URL(req.url).searchParams.get("k");
}

export const OWNER_ONLY = "This is the owner's private dashboard. Open it from your owner link.";
