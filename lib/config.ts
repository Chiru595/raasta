// Server-only runtime configuration. Read on every request so the same Docker
// image works with or without a key (no rebuild needed).
import path from "path";

export function sarvamKey(): string | null {
  if (process.env.RAASTA_FORCE_DEMO === "1") return null;
  const k = process.env.SARVAM_API_KEY?.trim();
  if (!k || k.startsWith("your_")) return null;
  return k;
}

export function isDemoMode(): boolean {
  return sarvamKey() === null;
}

export function dataDir(): string {
  return process.env.DATA_DIR || path.join(process.cwd(), "data");
}

export function publicBaseUrl(): string | null {
  const u = process.env.PUBLIC_BASE_URL?.trim();
  return u ? u.replace(/\/$/, "") : null;
}
