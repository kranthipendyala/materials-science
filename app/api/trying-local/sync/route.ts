import { NextRequest, NextResponse } from "next/server";
import { cmsPost } from "@/lib/cms";
import { tryingStore } from "@/lib/trying-store";

const CRON_SECRET = process.env.CRON_SECRET || "";

/**
 * POST /api/trying-local/sync
 * Reads all entries from the store (Redis on Vercel, JSON locally),
 * sends them to the CMS API in bulk, and removes successfully synced entries.
 *
 * Triggered by:
 * - Vercel cron (every 30 min, with Authorization: Bearer <CRON_SECRET>)
 * - Manual call from admin/dev
 */
export async function GET(req: NextRequest) {
  // Protect with CRON_SECRET if set
  if (CRON_SECRET) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${CRON_SECRET}`) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }
  }

  const entries = await tryingStore.readAll();

  if (entries.length === 0) {
    return NextResponse.json({ success: true, synced: 0, message: "No entries to sync" });
  }

  const synced: string[] = [];
  const failed: { id: string; error: string }[] = [];

  for (const entry of entries) {
    try {
      await cmsPost(`/trying-form-submissions/${entry.form_type}`, {
        name: entry.name,
        email: entry.email,
        pc_id: entry.pc_id,
        conference_id: entry.conference_id,
        form_type: entry.form_type,
        attempts: entry.attempts,
        created_at: entry.created_at,
        updated_at: entry.updated_at,
      });
      synced.push(entry.id);
    } catch (err) {
      failed.push({ id: entry.id, error: err instanceof Error ? err.message : "Unknown error" });
    }
  }

  // Remove synced entries from store, keep failed ones for retry
  const remaining = entries.filter((e) => !synced.includes(e.id));
  await tryingStore.writeAll(remaining);

  return NextResponse.json({
    success: true,
    synced: synced.length,
    failed: failed.length,
    remaining: remaining.length,
    errors: failed.length > 0 ? failed : undefined,
  });
}
