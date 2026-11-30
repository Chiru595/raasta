// Tiny key-value layer with two backends:
//  - Upstash Redis over its REST API (plain fetch, no SDK), used on Vercel where the
//    filesystem is ephemeral and every request may hit a different instance.
//  - Local JSON files in DATA_DIR (Docker volume), used everywhere else.
// The backend is picked at runtime from env, so the same build works in both places.
import { promises as fs } from "fs";
import path from "path";
import { dataDir } from "./config";

export interface KV {
  kind: "redis" | "file";
  getJSON<T>(key: string): Promise<T | null>;
  setJSON(key: string, value: unknown): Promise<void>;
  del(...keys: string[]): Promise<void>;
  /** Append to a list, keeping only the newest `max` items. */
  push(key: string, value: unknown, max: number): Promise<void>;
  list<T>(key: string): Promise<T[]>;
  getBin(key: string): Promise<Buffer | null>;
  setBin(key: string, value: Buffer, ttlSec?: number): Promise<void>;
  /** Atomic counter with an expiry, used for the daily API budget. */
  incr(key: string, ttlSec: number): Promise<number>;
}

// ---------------------------------------------------------------- Redis (Upstash REST)

function redisEnv(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function redis(cmd: (string | number)[]): Promise<unknown> {
  const env = redisEnv()!;
  const res = await fetch(env.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  const j = (await res.json().catch(() => ({}))) as { result?: unknown; error?: string };
  if (!res.ok || j.error) throw new Error(`redis ${cmd[0]} failed: ${j.error ?? res.status}`);
  return j.result;
}

async function redisPipeline(cmds: (string | number)[][]): Promise<unknown[]> {
  const env = redisEnv()!;
  const res = await fetch(`${env.url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
    cache: "no-store",
  });
  const j = (await res.json().catch(() => [])) as { result?: unknown; error?: string }[];
  if (!res.ok || !Array.isArray(j)) throw new Error(`redis pipeline failed: ${res.status}`);
  return j.map((r) => r.result);
}

const redisKV: KV = {
  kind: "redis",
  async getJSON<T>(key: string) {
    const v = (await redis(["GET", `raasta:${key}`])) as string | null;
    return v ? (JSON.parse(v) as T) : null;
  },
  async setJSON(key, value) {
    await redis(["SET", `raasta:${key}`, JSON.stringify(value)]);
  },
  async del(...keys) {
    if (keys.length) await redis(["DEL", ...keys.map((k) => `raasta:${k}`)]);
  },
  async push(key, value, max) {
    await redisPipeline([
      ["RPUSH", `raasta:${key}`, JSON.stringify(value)],
      ["LTRIM", `raasta:${key}`, -max, -1],
    ]);
  },
  async list<T>(key: string) {
    const v = (await redis(["LRANGE", `raasta:${key}`, 0, -1])) as string[] | null;
    return (v ?? []).map((x) => JSON.parse(x) as T);
  },
  async getBin(key) {
    const v = (await redis(["GET", `raasta:${key}`])) as string | null;
    return v ? Buffer.from(v, "base64") : null;
  },
  async setBin(key, value, ttlSec) {
    const cmd: (string | number)[] = ["SET", `raasta:${key}`, value.toString("base64")];
    if (ttlSec) cmd.push("EX", ttlSec);
    await redis(cmd);
  },
  async incr(key, ttlSec) {
    const [n] = await redisPipeline([
      ["INCR", `raasta:${key}`],
      ["EXPIRE", `raasta:${key}`, ttlSec],
    ]);
    return Number(n);
  },
};

// ---------------------------------------------------------------- Files (Docker volume)

const fileFor = (key: string, ext: string) => {
  if (!/^[a-zA-Z0-9:_.-]{1,160}$/.test(key)) throw new Error("bad key");
  const [ns, ...rest] = key.split(":");
  return path.join(dataDir(), ns, `${rest.join("_") || "_"}.${ext}`);
};

async function writeAtomic(file: string, data: string | Buffer) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
  await fs.writeFile(tmp, data);
  await fs.rename(tmp, file);
}

// Per-key promise chain so read-modify-write cycles in this process never interleave.
const locks = new Map<string, Promise<unknown>>();
function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(key) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  locks.set(key, next.catch(() => undefined));
  return next;
}

async function readJSON<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch {
    return null;
  }
}

const fileKV: KV = {
  kind: "file",
  getJSON: (key) => readJSON(fileFor(key, "json")),
  setJSON: (key, value) => withLock(key, () => writeAtomic(fileFor(key, "json"), JSON.stringify(value, null, 2))),
  async del(...keys) {
    for (const k of keys) {
      await fs.rm(fileFor(k, "json"), { force: true });
      await fs.rm(fileFor(k, "bin"), { force: true });
    }
  },
  push: (key, value, max) =>
    withLock(key, async () => {
      const file = fileFor(key, "json");
      const arr = ((await readJSON<unknown[]>(file)) ?? []).concat([value]).slice(-max);
      await writeAtomic(file, JSON.stringify(arr));
    }),
  list: async <T,>(key: string) => ((await readJSON<T[]>(fileFor(key, "json"))) ?? []),
  async getBin(key) {
    try {
      return await fs.readFile(fileFor(key, "bin"));
    } catch {
      return null;
    }
  },
  setBin: (key, value) => writeAtomic(fileFor(key, "bin"), value),
  incr: (key) =>
    withLock(key, async () => {
      const file = fileFor(key, "json");
      const n = ((await readJSON<number>(file)) ?? 0) + 1;
      await writeAtomic(file, JSON.stringify(n));
      return n;
    }),
};

export function kv(): KV {
  return redisEnv() ? redisKV : fileKV;
}
