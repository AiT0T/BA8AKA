import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type { CollectionMap, CollectionName } from "@/types/content";
import { SEED_DATA } from "./seed";

const ALL_COLLECTIONS: CollectionName[] = [
  "site",
  "articleCategories",
  "articles",
  "inspirations",
  "photos",
  "projects",
  "stacks",
  "travels",
  "fitness",
  "workspace",
  "timeline",
  "bookmarks",
  "friends",
  "resources",
  "todos",
  "requirements",
];

// Global cache & per-collection write queue (safe across Next.js HMR reloads)
const globalStore = globalThis as typeof globalThis & {
  __ba8akaCache?: Partial<CollectionMap>;
  __ba8akaLocks?: Map<string, Promise<unknown>>;
};

if (!globalStore.__ba8akaCache) {
  globalStore.__ba8akaCache = {};
}
if (!globalStore.__ba8akaLocks) {
  globalStore.__ba8akaLocks = new Map();
}

export function getDataDir(): string {
  const configured = process.env.DATA_DIR?.trim();
  if (configured) {
    return path.isAbsolute(configured)
      ? configured
      : path.resolve(process.cwd(), configured);
  }
  return path.join(process.cwd(), "data");
}

function getCollectionPath(name: CollectionName): string {
  return path.join(getDataDir(), `${name}.json`);
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(getDataDir(), { recursive: true });
}

async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  await ensureDataDir();
  const payload = JSON.stringify(data, null, 2);
  const tmpPath = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmpPath, payload, "utf8");
  try {
    await fs.rename(tmpPath, filePath);
  } catch (err) {
    // Windows fallback if destination is briefly locked
    await fs.copyFile(tmpPath, filePath);
    await fs.unlink(tmpPath).catch(() => {});
    if ((err as NodeJS.ErrnoException)?.code !== "EPERM" && (err as NodeJS.ErrnoException)?.code !== "EEXIST") {
      throw err;
    }
  }
}

function enqueue<T>(key: string, task: () => Promise<T>): Promise<T> {
  const locks = globalStore.__ba8akaLocks!;
  const prev = locks.get(key) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(task);
  locks.set(key, next);
  next.finally(() => {
    if (locks.get(key) === next) {
      locks.delete(key);
    }
  });
  return next;
}

export async function readCollection<K extends CollectionName>(
  name: K
): Promise<CollectionMap[K]> {
  const cache = globalStore.__ba8akaCache!;
  if (cache[name] !== undefined) {
    return structuredClone(cache[name] as CollectionMap[K]);
  }

  const filePath = getCollectionPath(name);
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as CollectionMap[K];
    cache[name] = parsed;
    return structuredClone(parsed);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      const initial = structuredClone(SEED_DATA[name]);
      cache[name] = initial;
      // Persist seed file lazily (skip if read-only build environment)
      await atomicWriteJson(filePath, initial).catch(() => {});
      return structuredClone(initial);
    }
    throw err;
  }
}

export async function writeCollection<K extends CollectionName>(
  name: K,
  value: CollectionMap[K]
): Promise<CollectionMap[K]> {
  return enqueue(name, async () => {
    const copy = structuredClone(value);
    await atomicWriteJson(getCollectionPath(name), copy);
    globalStore.__ba8akaCache![name] = copy;
    return structuredClone(copy);
  });
}

export async function mutateCollection<K extends CollectionName>(
  name: K,
  updater: (current: CollectionMap[K]) => CollectionMap[K] | Promise<CollectionMap[K]>
): Promise<CollectionMap[K]> {
  return enqueue(name, async () => {
    const current = await readCollection(name);
    const updated = await updater(current);
    const copy = structuredClone(updated);
    await atomicWriteJson(getCollectionPath(name), copy);
    globalStore.__ba8akaCache![name] = copy;
    return structuredClone(copy);
  });
}

export async function exportAllData(): Promise<CollectionMap> {
  const result = {} as CollectionMap;
  for (const name of ALL_COLLECTIONS) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (result as any)[name] = await readCollection(name);
  }
  return result;
}

export async function importAllData(payload: Partial<CollectionMap>): Promise<string[]> {
  const imported: string[] = [];
  for (const name of ALL_COLLECTIONS) {
    if (payload[name] !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await writeCollection(name, payload[name] as any);
      imported.push(name);
    }
  }
  return imported;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
}
