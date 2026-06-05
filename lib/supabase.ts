import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!browserClient) {
    browserClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
  }
  return browserClient;
}

// Server-only — service role for trusted API routes that need to mutate
// scores and bypass RLS. Do NOT import from client components.
export function getSupabaseAdmin(): SupabaseClient | null {
  if (
    !process.env.SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  )
    return null;
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}

/**
 * Server-side client with graceful fallback. Used by API routes that
 * mutate shared state (rooms, leaderboards). Prefers the service-role
 * admin client when configured, falls back to the anon client (using
 * NEXT_PUBLIC_SUPABASE_URL/ANON_KEY) when not.
 *
 * Most local-dev installs only have the NEXT_PUBLIC_ vars — without
 * this fallback the rooms API silently 503s and the user just sees
 * "Could not host" with no clue why. Now we at least try the anon
 * path, which works as long as RLS policies permit the operation.
 */
export function getSupabaseServer(): SupabaseClient | null {
  const admin = getSupabaseAdmin();
  if (admin) return admin;
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon =
    process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  return createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// ----- Types -----

export type Submission = {
  id: string;
  hanzi: string;
  display_name: string;
  image_path: string;
  image_url: string;
  score: number | null;
  score_recognition: number | null;
  score_balance: number | null;
  score_strokes: number | null;
  feedback: string | null;
  scored_at: string | null;
  upvotes: number;
  flagged: boolean;
  device_id: string;
  created_at: string;
};
