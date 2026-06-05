import { NextResponse } from "next/server";
import { getSupabase, getSupabaseAdmin } from "@/lib/supabase";

/**
 * POST /api/account/delete
 *
 * Permanently deletes the calling user's account + every row keyed on their
 * user_id. Idempotent — re-deleting is a no-op.
 *
 * Auth: relies on the caller's Supabase session cookie. We read the user
 * from the per-request anon client, then perform the actual deletion with
 * the service-role admin client (the only one allowed to call
 * auth.admin.deleteUser).
 *
 * No client can call this without being signed in — auth.getUser() returns
 * null otherwise and we short-circuit.
 */
export async function POST() {
  const supabase = getSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase not configured" },
      { status: 503 },
    );
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const userId = userData.user.id;

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          "Server lacks SUPABASE_SERVICE_ROLE_KEY — account deletion requires it",
      },
      { status: 503 },
    );
  }

  // Best-effort row cleanup before deleting the auth user. ON DELETE CASCADE
  // on user_progress.user_id (see schema.sql) handles the rest automatically
  // when the user row goes away, but we do it explicitly so leftover rows
  // from tables without cascade are also nuked.
  await admin.from("user_progress").delete().eq("user_id", userId);

  const { error: delErr } = await admin.auth.admin.deleteUser(userId);
  if (delErr) {
    return NextResponse.json(
      { error: `Failed to delete user: ${delErr.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
