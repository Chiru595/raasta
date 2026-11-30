import { newId, saveHome } from "@/lib/store";
import { isLangCode } from "@/lib/languages";
import { doorSentenceEn } from "@/lib/localize";
import { translate } from "@/lib/sarvam";
import type { Door, Home, Rule, Step } from "@/lib/types";
import { fail, ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Create a home from the owner's confirmed draft. */
export const POST = safe(async (req: Request) => {
  const b = (await req.json().catch(() => ({}))) as {
    ownerName?: string;
    label?: string;
    ownerLang?: string;
    pin?: { lat: number; lng: number } | null;
    steps?: Step[];
    door?: Door;
    rules?: Rule[];
  };
  if (!isLangCode(b.ownerLang) || !Array.isArray(b.steps) || b.steps.length === 0) return fail(400, "Please add at least one step.");
  const door: Door = { gate: "", floor: "", flat: "", notes: "", ...(b.door ?? {}) };
  const doorEn = doorSentenceEn(door);
  const doorText: Home["doorText"] = { "en-IN": doorEn };
  if (doorEn && b.ownerLang !== "en-IN") doorText[b.ownerLang] = await translate(doorEn, "en-IN", b.ownerLang).catch(() => doorEn);
  const pin =
    b.pin && Number.isFinite(b.pin.lat) && Number.isFinite(b.pin.lng) ? { lat: Number(b.pin.lat), lng: Number(b.pin.lng) } : null;

  const home: Home = {
    id: newId(),
    createdAt: new Date().toISOString(),
    ownerName: (b.ownerName ?? "").slice(0, 60),
    ownerLang: b.ownerLang,
    label: (b.label?.trim() || (b.ownerName ? `${b.ownerName}'s home` : "My home")).slice(0, 120),
    pin,
    steps: b.steps.slice(0, 15).map((s, i) => ({ ...s, step_no: i + 1, quote: undefined })),
    door,
    doorText,
    rules: (b.rules ?? []).slice(0, 15),
    relay: [],
    visitorLog: [],
    emergency: { active: false },
  };
  await saveHome(home);
  return ok({ id: home.id });
});
