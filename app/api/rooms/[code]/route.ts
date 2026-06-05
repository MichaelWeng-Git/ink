import { NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase";

type Ctx = { params: Promise<{ code: string }> };

// GET /api/rooms/[code] — return room state + players list (used by lobby polling)
export async function GET(_req: Request, ctx: Ctx) {
  const { code } = await ctx.params;
  if (!/^[0-9]{6}$/.test(code)) {
    return NextResponse.json({ error: "Bad code" }, { status: 400 });
  }
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json(
      { error: "Supabase not configured" },
      { status: 503 },
    );
  }

  const [{ data: room, error: roomErr }, { data: players, error: playersErr }] =
    await Promise.all([
      sb.from("rooms").select("*").eq("code", code).maybeSingle(),
      sb
        .from("room_players")
        .select("device_id, display_name, score, correct, finished_at, joined_at")
        .eq("room_code", code)
        .order("joined_at", { ascending: true }),
    ]);

  if (roomErr) {
    return NextResponse.json({ error: roomErr.message }, { status: 500 });
  }
  if (!room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }
  if (playersErr) {
    return NextResponse.json({ error: playersErr.message }, { status: 500 });
  }

  return NextResponse.json({
    code: room.code,
    hostDevice: room.host_device,
    level: room.level,
    type: room.type,
    status: room.status,
    startedAt: room.started_at,
    players: players ?? [],
  });
}

// POST /api/rooms/[code] — multipurpose action endpoint
// Body: { action: "join" | "start" | "score" | "leave", ... }
export async function POST(req: Request, ctx: Ctx) {
  const { code } = await ctx.params;
  if (!/^[0-9]{6}$/.test(code)) {
    return NextResponse.json({ error: "Bad code" }, { status: 400 });
  }
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json(
      { error: "Supabase not configured" },
      { status: 503 },
    );
  }
  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    deviceId?: string;
    displayName?: string;
    score?: number;
    correct?: number;
  };

  const deviceId = String(body.deviceId ?? "").slice(0, 64);
  if (!deviceId) {
    return NextResponse.json({ error: "Missing deviceId" }, { status: 400 });
  }

  if (body.action === "join") {
    const name = String(body.displayName ?? "").trim().slice(0, 32);
    if (!name) {
      return NextResponse.json({ error: "Missing displayName" }, { status: 400 });
    }
    // Confirm the room exists & is still in lobby
    const { data: room } = await sb
      .from("rooms")
      .select("status")
      .eq("code", code)
      .maybeSingle();
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }
    if (room.status !== "lobby") {
      return NextResponse.json(
        { error: "Game already started" },
        { status: 409 },
      );
    }
    const { error } = await sb
      .from("room_players")
      .upsert(
        {
          room_code: code,
          device_id: deviceId,
          display_name: name,
          score: 0,
          correct: 0,
        },
        { onConflict: "room_code,device_id" },
      );
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "start") {
    // Only the host may start
    const { data: room } = await sb
      .from("rooms")
      .select("host_device, status")
      .eq("code", code)
      .maybeSingle();
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }
    if (room.host_device !== deviceId) {
      return NextResponse.json({ error: "Not the host" }, { status: 403 });
    }
    if (room.status !== "lobby") {
      return NextResponse.json({ ok: true }); // already started
    }
    const { error } = await sb
      .from("rooms")
      .update({ status: "playing", started_at: new Date().toISOString() })
      .eq("code", code);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "score") {
    const score = Math.max(0, Math.min(100, Number(body.score) || 0));
    const correct = Math.max(0, Math.floor(Number(body.correct) || 0));
    const { error } = await sb
      .from("room_players")
      .update({
        score,
        correct,
        finished_at: new Date().toISOString(),
      })
      .eq("room_code", code)
      .eq("device_id", deviceId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    // If everyone has finished, mark the room as done.
    const { data: players } = await sb
      .from("room_players")
      .select("finished_at")
      .eq("room_code", code);
    if (
      players &&
      players.length > 0 &&
      players.every((p) => p.finished_at !== null)
    ) {
      await sb
        .from("rooms")
        .update({ status: "done" })
        .eq("code", code);
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "leave") {
    await sb
      .from("room_players")
      .delete()
      .eq("room_code", code)
      .eq("device_id", deviceId);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
