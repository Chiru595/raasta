// Home store on top of the KV layer (Redis on Vercel, JSON files in Docker).
// A home is split into keys so concurrent writers never clobber each other:
//   home:<id>       core data (steps, rules, door, pin, translations)
//   relay:<id>      append-only list of owner <-> visitor messages
//   log:<id>        append-only visitor log
//   emergency:<id>  emergency state
//   audio:<name>    recorded clips
import crypto from "crypto";
import { kv } from "./kv";
import type { EmergencyState, Home, RelayMessage, VisitorLogEntry } from "./types";
import { DEMO_HOME_ID } from "./constants";
import { buildDemoHome } from "./seed";

const SAFE_ID = /^[a-zA-Z0-9_-]{1,64}$/;
const MAX_RELAY = 200;
const MAX_LOG = 300;

type CoreHome = Omit<Home, "relay" | "visitorLog" | "emergency">;

export function newId(len = 8): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(len);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function core(h: Home | CoreHome): CoreHome {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { relay, visitorLog, emergency, ...rest } = h as Home;
  return rest;
}

/** Fill fields added after a home was first saved, so older data keeps working. */
function normalize(c: CoreHome): CoreHome {
  c.rules = c.rules ?? [];
  if (!c.doorText) c.doorText = c.isDemo ? buildDemoHome().doorText : {};
  return c;
}

export async function getHome(id: string): Promise<Home | null> {
  if (!SAFE_ID.test(id)) return null;
  const store = kv();
  let c = await store.getJSON<CoreHome>(`home:${id}`);
  if (!c) {
    if (id !== DEMO_HOME_ID) return null;
    c = core(buildDemoHome());
    await store.setJSON(`home:${id}`, c);
  }
  const [relay, visitorLog, emergency] = await Promise.all([
    store.list<RelayMessage>(`relay:${id}`),
    store.list<VisitorLogEntry>(`log:${id}`),
    store.getJSON<EmergencyState>(`emergency:${id}`),
  ]);
  return { ...normalize(c), relay, visitorLog, emergency: emergency ?? { active: false } };
}

export async function saveHome(home: Home): Promise<Home> {
  await kv().setJSON(`home:${home.id}`, core(home));
  return home;
}

/** Load, mutate and save a home's core data (steps, rules, translations). */
export async function updateHome(id: string, mutate: (h: Home) => void | Promise<void>): Promise<Home | null> {
  const h = await getHome(id);
  if (!h) return null;
  await mutate(h);
  await kv().setJSON(`home:${id}`, core(h));
  return h;
}

export async function appendRelay(id: string, m: RelayMessage) {
  await kv().push(`relay:${id}`, m, MAX_RELAY);
}

export async function appendLog(id: string, e: VisitorLogEntry) {
  await kv().push(`log:${id}`, e, MAX_LOG);
}

export async function setEmergency(id: string, e: EmergencyState) {
  await kv().setJSON(`emergency:${id}`, e);
}

export async function getEmergency(id: string): Promise<EmergencyState> {
  return (await kv().getJSON<EmergencyState>(`emergency:${id}`)) ?? { active: false };
}

export async function clearHistory(id: string) {
  await kv().del(`relay:${id}`, `log:${id}`, `emergency:${id}`);
}

export async function resetDemoHome(): Promise<Home> {
  const seeded = buildDemoHome();
  await kv().del(`relay:${seeded.id}`, `log:${seeded.id}`, `emergency:${seeded.id}`);
  return saveHome(seeded);
}

// ---- audio ----

const SAFE_AUDIO = /^[a-z0-9_-]{1,80}\.(wav|mp3|webm|ogg)$/;

export async function saveAudio(buf: Buffer, ext = "wav"): Promise<string> {
  const name = `${Date.now()}-${newId(6)}.${ext}`;
  await kv().setBin(`audio:${name.replace(/\./g, "_")}`, buf);
  return name;
}

export async function readAudio(name: string): Promise<Buffer | null> {
  if (!SAFE_AUDIO.test(name)) return null;
  return kv().getBin(`audio:${name.replace(/\./g, "_")}`);
}
