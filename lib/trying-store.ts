/**
 * Storage abstraction for "trying" form submissions.
 *
 * - Production (Vercel): Redis via REDIS_URL
 * - Local dev: JSON file on disk (data/trying-submissions.json)
 *
 * Both backends expose the same interface so route handlers are storage-agnostic.
 */

import fs from "fs";
import path from "path";

// ── Types ──

export interface TryingEntry {
  id: string;
  name: string;
  email: string;
  pc_id: number;
  conference_id: number;
  form_type: string;
  attempts: number;
  created_at: string;
  updated_at: string;
}

export interface TryingStore {
  readAll(): Promise<TryingEntry[]>;
  writeAll(entries: TryingEntry[]): Promise<void>;
}

// ── Redis store (used on Vercel) ──

const REDIS_KEY = "trying-submissions";

function createRedisStore(): TryingStore {
  const { createClient } = require("redis") as typeof import("redis");

  let clientPromise: ReturnType<ReturnType<typeof createClient>["connect"]> | null = null;

  async function getClient() {
    if (!clientPromise) {
      const client = createClient({ url: process.env.REDIS_URL! });
      client.on("error", (err: Error) => console.error("Redis error:", err));
      clientPromise = client.connect();
    }
    return clientPromise;
  }

  return {
    async readAll(): Promise<TryingEntry[]> {
      const client = await getClient();
      const raw = await client.get(REDIS_KEY);
      if (!raw) return [];
      try {
        return JSON.parse(raw);
      } catch {
        return [];
      }
    },
    async writeAll(entries: TryingEntry[]): Promise<void> {
      const client = await getClient();
      if (entries.length === 0) {
        await client.del(REDIS_KEY);
      } else {
        await client.set(REDIS_KEY, JSON.stringify(entries));
      }
    },
  };
}

// ── JSON file store (local dev) ──

const FILE_PATH = path.join(process.cwd(), "data", "trying-submissions.json");

function createFileStore(): TryingStore {
  return {
    async readAll(): Promise<TryingEntry[]> {
      try {
        if (!fs.existsSync(FILE_PATH)) return [];
        const raw = fs.readFileSync(FILE_PATH, "utf-8");
        return JSON.parse(raw);
      } catch {
        return [];
      }
    },
    async writeAll(entries: TryingEntry[]): Promise<void> {
      const dir = path.dirname(FILE_PATH);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(FILE_PATH, JSON.stringify(entries, null, 2), "utf-8");
    },
  };
}

// ── Export singleton ──

const useRedis = !!process.env.REDIS_URL;

export const tryingStore: TryingStore = useRedis
  ? createRedisStore()
  : createFileStore();

export function generateId(): string {
  return `try_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
