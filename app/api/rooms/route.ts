import { NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase";

// POST /api/rooms — create a room (host action)
// Body: { hostDevice, level, type }
export async function POST(req: Request) {
  // Prefer admin (service-role) client, fall back to anon. Without the
  // fallback, dev installs that only have NEXT_PUBLIC_ env vars got a
  // silent 503 and "Could not host" with no diagnostic.
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json(
      {
        error:
          "Supabase env not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local (or the service-role pair).",
      },
      { status: 503 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    hostDevice?: string;
    level?: number;
    type?: string;
  };
  const hostDevice = String(body.hostDevice ?? "").slice(0, 64);
  const level = Number(body.level);
  const type = String(body.type ?? "");

  if (!hostDevice) {
    return NextResponse.json({ error: "Missing hostDevice" }, { status: 400 });
  }
  // HSK 1-9 from the placement test. The rooms table has a CHECK
  // constraint `rooms_level_check` that historically limited level to
  // 1..4 (when the multiplayer flow only supported those decks). Until
  // that constraint is widened in Supabase (see scripts/widen-rooms-level.sql),
  // clamp the inserted value to 4 so HSK 5-9 users can still host —
  // they'll play with HSK 4 vocab, which is the closest we have.
  if (!Number.isInteger(level) || level < 1 || level > 9) {
    return NextResponse.json({ error: "Invalid level" }, { status: 400 });
  }
  const insertLevel = Math.min(level, 4);
  if (!["vocab", "reading", "writing", "mixed"].includes(type)) {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  // Try up to 8 codes before giving up on collision.
  for (let i = 0; i < 8; i++) {
    const code = String(Math.floor(Math.random() * 1_000_000)).padStart(6, "0");
    const { error } = await sb
      .from("rooms")
      .insert({ code, host_device: hostDevice, level: insertLevel, type, status: "lobby" });
    if (!error) {
      return NextResponse.json({ code });
    }
    // 23505 = unique violation → retry
    if (error.code !== "23505") {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }
  return NextResponse.json(
    { error: "Could not allocate room code" },
    { status: 500 },
  );
}
