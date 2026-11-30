import { headers } from "next/headers";
import { publicBaseUrl } from "./config";

/** Base URL for share links: PUBLIC_BASE_URL if set, else the request's own host. */
export function baseUrl(): string {
  const fixed = publicBaseUrl();
  if (fixed) return fixed;
  const h = headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
