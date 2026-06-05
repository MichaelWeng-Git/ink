# Handwriting backend setup

Five minutes, three steps.

## 1. Create a Supabase project

- Go to <https://supabase.com> → New project
- Pick a region near your users
- Save the database password somewhere

## 2. Run the schema

- Open the project → SQL Editor → New query
- Paste the contents of `supabase/schema.sql`
- Run

This creates:

- `submissions` table (one row per uploaded handwriting photo)
- `votes` table (one row per device per submission)
- `handwriting` storage bucket (public)
- RLS policies that let anyone read, anyone insert, no one update except the
  server (service role) for scoring
- Two views (`leaderboard_all_time`, `leaderboard_week`) for convenience

## 3. Set environment variables

Copy `.env.example` to `.env.local` and fill in:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...     # Settings → API → "anon public"

SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...          # Settings → API → "service_role" (keep secret)

ANTHROPIC_API_KEY=sk-ant-...              # https://console.anthropic.com/settings/keys
```

Restart the dev server. Visit `/write` and upload.

## How scoring works

1. Browser uploads the photo to Supabase Storage (`handwriting/{hanzi}/{deviceId}-{ts}.jpg`)
2. Browser inserts a `submissions` row (no score yet)
3. Browser POSTs to `/api/score` with the submission id
4. Server downloads the image, base64s it, sends to Claude (`claude-sonnet-4-6`) with vision
5. Claude returns four numbers (recognition, balance, strokes, overall) + one-line feedback
6. Server updates the row using the service-role client (bypasses RLS)
7. Browser refetches the row and shows the result

Cost: ~$0.005 per submission (Sonnet 4.6 with caching of the system prompt).

## Moderation

If Claude detects the image is not handwriting (a screenshot, NSFW, etc.) it
returns `is_handwriting: false`. The server marks the row `flagged = true` and
the row stops appearing in the leaderboard. The submitter sees a friendly error.

To manually flag, set `flagged = true` in the row.

## Anti-spam

Each device gets a UUID stored in localStorage (`han.device-id`). The
`device_id` column is required on every submission and vote. To rate-limit you
can add a Postgres `BEFORE INSERT` trigger that rejects more than N
submissions per device per hour.
