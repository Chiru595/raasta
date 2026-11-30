export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/** Short text for "delivery instructions" boxes in food / parcel apps. */
export function deliveryText(url: string, door: { gate: string; floor: string; flat: string }): string {
  const parts = [door.gate, door.floor, door.flat && `Flat ${door.flat}`].filter(Boolean).join(", ");
  return `Voice directions in your language: ${url}${parts ? ` (${parts})` : ""}`;
}
