/**
 * Dead-letter store for form submissions that could NOT be saved to either the
 * primary Form API (apicdbms) or the CMS fallback. Last-resort capture so a
 * submission is never lost while the user still gets a success response.
 *
 * Mirrors trying-store's backend split so it actually persists in production:
 * - Production (Vercel): Redis via REDIS_URL — the local filesystem is
 *   ephemeral and per-instance on serverless, so a JSON file there would be
 *   lost, which is worse than useless: it looks captured but is gone.
 * - Local dev: JSON file on disk (data/failed-submissions.json).
 *
 * Every function is fire-and-forget and never throws — callers rely on this to
 * keep the request path from failing.
 */

import fs from "fs";
import path from "path";

export interface FailedSubmission {
  id: string;
  form_type: string;
  api_form_type: string;
  fields: Record<string, unknown>;
  api_error?: string;
  cms_error?: string;
  created_at: string;
}

const REDIS_KEY = "failed-submissions";
const FILE_PATH = path.join(process.cwd(), "data", "failed-submissions.json");
const useRedis = !!process.env.REDIS_URL;

// ── Redis backend (Vercel) ──

let clientPromise: Promise<unknown> | null = null;

async function getRedis() {
  const { createClient } = require("redis") as typeof import("redis");
  if (!clientPromise) {
    const client = createClient({ url: process.env.REDIS_URL! });
    client.on("error", (err: Error) => console.error("[failed-submissions] Redis error:", err));
    clientPromise = client.connect();
  }
  return clientPromise as Promise<ReturnType<typeof createClient>>;
}

async function appendRedis(entry: FailedSubmission): Promise<void> {
  const client = await getRedis();
  const raw = await client.get(REDIS_KEY);
  let list: FailedSubmission[] = [];
  if (raw) {
    try {
      list = JSON.parse(raw);
    } catch {
      list = [];
    }
  }
  list.push(entry);
  await client.set(REDIS_KEY, JSON.stringify(list));
}

// ── JSON file backend (local dev) ──

function appendFile(entry: FailedSubmission): void {
  const dir = path.dirname(FILE_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  let list: FailedSubmission[] = [];
  if (fs.existsSync(FILE_PATH)) {
    try {
      list = JSON.parse(fs.readFileSync(FILE_PATH, "utf-8"));
    } catch {
      list = [];
    }
  }
  list.push(entry);
  fs.writeFileSync(FILE_PATH, JSON.stringify(list, null, 2), "utf-8");
}

/**
 * Persist a submission that failed both the primary API and the CMS fallback.
 * Never throws — a storage failure here is logged, not surfaced.
 */
export async function saveFailedSubmission(
  entry: Omit<FailedSubmission, "id" | "created_at">,
): Promise<void> {
  const record: FailedSubmission = {
    ...entry,
    id: `fail_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    created_at: new Date().toISOString(),
  };
  try {
    if (useRedis) {
      await appendRedis(record);
    } else {
      appendFile(record);
    }
  } catch (err) {
    // Truly last resort: nothing else to fall back to. Log the full payload so
    // it can at least be recovered from server logs.
    console.error("[failed-submissions] Dead-letter store failed; payload:", JSON.stringify(record), err);
  }
}
