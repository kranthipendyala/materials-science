import { NextRequest, NextResponse } from "next/server";
import { tryingStore, generateId } from "@/lib/trying-store";

// ── Route handlers ──

export async function POST(req: NextRequest) {
  try {
    const { id, name, email, pc_id, conference_id, form_type } = await req.json();

    if (!email && !name) {
      return NextResponse.json({ success: false, message: "name or email required" }, { status: 400 });
    }

    const entries = await tryingStore.readAll();
    const now = new Date().toISOString();

    // 1. If session id is provided, find that entry first (same page session)
    const sessionIdx = id ? entries.findIndex((e) => e.id === id) : -1;

    // 2. Dedup: find existing entry by email + conference_id + pc_id + form_type
    let dupIdx = -1;
    if (email) {
      dupIdx = entries.findIndex((e) =>
        e.conference_id === conference_id && e.pc_id === pc_id && e.form_type === form_type && e.email === email
      );
    }

    if (dupIdx >= 0 && dupIdx !== sessionIdx) {
      // Email match found in a different entry — merge session entry into it
      if (name) entries[dupIdx].name = name;
      entries[dupIdx].email = email;
      entries[dupIdx].attempts += 1;
      entries[dupIdx].updated_at = now;
      // Remove the orphan session entry (name-only, no email)
      if (sessionIdx >= 0) {
        entries.splice(sessionIdx, 1);
      }
      await tryingStore.writeAll(entries);
      return NextResponse.json({ success: true, id: entries[dupIdx > sessionIdx ? dupIdx - 1 : dupIdx].id });
    }

    if (sessionIdx >= 0) {
      // Update same session entry
      if (name) entries[sessionIdx].name = name;
      if (email) entries[sessionIdx].email = email;
      entries[sessionIdx].updated_at = now;
      await tryingStore.writeAll(entries);
      return NextResponse.json({ success: true, id: entries[sessionIdx].id });
    }

    // 3. Match by name (no email yet) to avoid orphan duplicates
    if (!email && name) {
      const nameIdx = entries.findIndex((e) =>
        e.conference_id === conference_id && e.pc_id === pc_id && e.form_type === form_type && e.name === name && !e.email
      );
      if (nameIdx >= 0) {
        entries[nameIdx].attempts += 1;
        entries[nameIdx].updated_at = now;
        await tryingStore.writeAll(entries);
        return NextResponse.json({ success: true, id: entries[nameIdx].id });
      }
    }

    // 4. New entry
    const newId = generateId();
    entries.push({
      id: newId,
      name: name || "",
      email: email || "",
      pc_id,
      conference_id,
      form_type,
      attempts: 1,
      created_at: now,
      updated_at: now,
    });

    await tryingStore.writeAll(entries);
    return NextResponse.json({ success: true, id: newId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save trying data";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function GET() {
  const entries = await tryingStore.readAll();
  return NextResponse.json({ success: true, count: entries.length, data: entries });
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, message: "id required" }, { status: 400 });
    }

    const entries = await tryingStore.readAll();
    const filtered = entries.filter((e) => e.id !== id);
    await tryingStore.writeAll(filtered);
    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete trying data";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
