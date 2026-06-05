-- Ink · Diary entries
-- One short entry per device per day. Momo replies with gentle corrections.
-- Anonymous-friendly: keyed by device_id; optional user_id when signed in.

CREATE TABLE IF NOT EXISTS diary_entries (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id    TEXT NOT NULL,
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  day          DATE NOT NULL,                   -- local day the entry belongs to
  raw_text     TEXT NOT NULL CHECK (length(raw_text) BETWEEN 1 AND 2000),

  momo_reply   JSONB NOT NULL,                  -- { hanzi, pinyin, en, mood }
  corrections  JSONB NOT NULL DEFAULT '[]',     -- [{ span, suggestion, note }]
  picked_word  JSONB,                           -- { hanzi, pinyin, en } | null
  hsk_level    SMALLINT NOT NULL CHECK (hsk_level BETWEEN 1 AND 9),

  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (device_id, day)
);

CREATE INDEX IF NOT EXISTS diary_device_day_idx
  ON diary_entries (device_id, day DESC);

CREATE INDEX IF NOT EXISTS diary_user_day_idx
  ON diary_entries (user_id, day DESC)
  WHERE user_id IS NOT NULL;

ALTER TABLE diary_entries ENABLE ROW LEVEL SECURITY;

-- The API route uses the service role, so RLS is mostly belt-and-suspenders.
-- Anyone can insert/update through the API; reads are gated by device_id at
-- the application layer (the API filters by the device_id from the caller).
CREATE POLICY "Public insert diary"
  ON diary_entries FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public update diary"
  ON diary_entries FOR UPDATE
  USING (true);

CREATE POLICY "Public read diary"
  ON diary_entries FOR SELECT
  USING (true);
