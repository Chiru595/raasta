"use client";
// Remembers the homes this phone created, with their private owner keys, so the owner can
// reopen the dashboard from the landing page without hunting for the owner link.

const KEY = "raasta:owner-homes";

export interface SavedHome {
  id: string;
  key: string;
  label: string;
}

export function savedHomes(): SavedHome[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((h) => h && typeof h.id === "string" && typeof h.key === "string") : [];
  } catch {
    return [];
  }
}

export function rememberHome(h: SavedHome, sync = true) {
  try {
    const rest = savedHomes().filter((x) => x.id !== h.id);
    localStorage.setItem(KEY, JSON.stringify([h, ...rest].slice(0, 10)));
  } catch {
    /* storage blocked: the owner link still works */
  }
  // Logged in with a phone number? Save it to the account too, so other phones see it.
  if (sync && h.key) void import("./account").then((a) => a.linkHome(h)).catch(() => {});
}

export function savedOwnerKey(id: string): string | null {
  return savedHomes().find((h) => h.id === id)?.key ?? null;
}
