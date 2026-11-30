// JSON file store. One file per home in DATA_DIR/homes, audio clips in DATA_DIR/audio.
// Writes are atomic (tmp file + rename) and serialised per home, so concurrent polls
// and updates can't corrupt a file. No database server, no native modules.
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { dataDir } from "./config";
import type { Home } from "./types";
import { DEMO_HOME_ID } from "./constants";
import { buildDemoHome } from "./seed";

const homesDir = () => path.join(dataDir(), "homes");
export const audioDir = () => path.join(dataDir(), "audio");

const SAFE_ID = /^[a-zA-Z0-9_-]{1,64}$/;

async function ensureDirs() {
  await fs.mkdir(homesDir(), { recursive: true });
  await fs.mkdir(audioDir(), { recursive: true });
}

function homePath(id: string) {
  if (!SAFE_ID.test(id)) throw new Error("bad id");
  return path.join(homesDir(), `${id}.json`);
}

export function newId(len = 8): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(len);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

async function writeAtomic(file: string, data: string | Buffer) {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, data);
  await fs.rename(tmp, file);
}

// Per-home promise chain so read-modify-write cycles never interleave.
const locks = new Map<string, Promise<unknown>>();
function withLock<T>(id: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(id) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  locks.set(id, next.catch(() => undefined));
  return next;
}

export async function getHome(id: string): Promise<Home | null> {
  if (!SAFE_ID.test(id)) return null;
  await ensureDirs();
  try {
    const raw = await fs.readFile(homePath(id), "utf8");
    return normalize(JSON.parse(raw) as Home);
  } catch {
    if (id === DEMO_HOME_ID) {
      const seeded = buildDemoHome();
      await writeAtomic(homePath(id), JSON.stringify(seeded, null, 2));
      return seeded;
    }
    return null;
  }
}

/** Fill fields added after a home was first saved, so older JSON keeps working. */
function normalize(h: Home): Home {
  h.relay = Array.isArray(h.relay) ? h.relay.filter((m) => m && "visitorId" in m) : [];
  h.visitorLog = Array.isArray(h.visitorLog) ? h.visitorLog : [];
  h.emergency = h.emergency ?? { active: false };
  h.rules = h.rules ?? [];
  if (!h.doorText) h.doorText = h.isDemo ? buildDemoHome().doorText : {};
  return h;
}

export async function saveHome(home: Home): Promise<Home> {
  await ensureDirs();
  await withLock(home.id, () => writeAtomic(homePath(home.id), JSON.stringify(home, null, 2)));
  return home;
}

/** Atomically load, mutate and save a home. Returns null if it doesn't exist. */
export async function updateHome(
  id: string,
  mutate: (h: Home) => void | Promise<void>,
): Promise<Home | null> {
  return withLock(id, async () => {
    const h = await getHome(id);
    if (!h) return null;
    await mutate(h);
    await writeAtomic(homePath(id), JSON.stringify(h, null, 2));
    return h;
  });
}

export async function resetDemoHome(): Promise<Home> {
  const seeded = buildDemoHome();
  return saveHome(seeded);
}

// ---- audio ----

const SAFE_AUDIO = /^[a-z0-9_-]{1,80}\.(wav|mp3|webm|ogg)$/;

export async function saveAudio(buf: Buffer, ext = "wav"): Promise<string> {
  await ensureDirs();
  const name = `${Date.now()}-${newId(6)}.${ext}`;
  await writeAtomic(path.join(audioDir(), name), buf);
  return name;
}

export async function readAudio(name: string): Promise<Buffer | null> {
  if (!SAFE_AUDIO.test(name)) return null;
  try {
    return await fs.readFile(path.join(audioDir(), name));
  } catch {
    return null;
  }
}
