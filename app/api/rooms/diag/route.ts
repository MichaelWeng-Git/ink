import { NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase";

/**
 * GET /api/rooms/diag — diagnostic for room hosting.
 * Returns:
 *   {
 *     envOk: boolean,
 *     usingClient: "admin" | "anon" | "none",
 *     roomsTableExists: boolean,
 *     roomPlayersTableExists: boolean,
 *     canInsert: boolean,
 *     errors: string[],
 *   }
 *
 * Surfaced in JoinGameBar via a "🔍 Diagnose" link when hosting fails.
 * Tells the user EXACTLY which piece of setup is missing instead of a
 * generic "Could not host".
 */
export async function GET() {
  const errors: string[] = [];
  const hasAdmin = !!(
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  const hasAnon = !!(
    (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    (process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );

  const sb = getSupabaseServer();
  const usingClient = hasAdmin ? "admin" : sb ? "anon" : "none";

  if (!sb) {
    errors.push(
      "No Supabase env vars found. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or the service-role pair) in .env.local and restart the dev server.",
    );
    return NextResponse.json({
      envOk: false,
      usingClient,
      roomsTableExists: false,
      roomPlayersTableExists: false,
      canInsert: false,
      errors,
    });
  }

  // Probe rooms table
  let roomsTableExists = false;
  {
    const { error } = await sb.from("rooms").select("code").limit(1);
    if (!error) roomsTableExists = true;
    else errors.push(`rooms table: ${error.message}`);
  }

  // Probe room_players table
  let roomPlayersTableExists = false;
  {
    const { error } = await sb.from("room_players").select("device_id").limit(1);
    if (!error) roomPlayersTableExists = true;
    else errors.push(`room_players table: ${error.message}`);
  }

  // Try a real insert (and clean it up)
  let canInsert = false;
  if (roomsTableExists) {
    const probeCode = String(Math.floor(Math.random() * 1_000_000)).padStart(
      6,
      "0",
    );
    const { error } = await sb.from("rooms").insert({
      code: probeCode,
      host_device: "_diag",
      level: 1,
      type: "vocab",
      status: "lobby",
    });
    if (!error) {
      canInsert = true;
      await sb.from("rooms").delete().eq("code", probeCode);
    } else {
      errors.push(`insert probe: ${error.message} (code ${error.code ?? "?"})`);
    }
  }

  return NextResponse.json({
    envOk: hasAdmin || hasAnon,
    usingClient,
    roomsTableExists,
    roomPlayersTableExists,
    canInsert,
    errors,
  });
}
