-- Ink · Mò Mò's Diary
-- The mascot writes a tiny diary entry every day, using words pulled from
-- the learner's own deck. One entry per device per day.

CREATE TABLE IF NOT EXISTS momo_diary_entries (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id    TEXT NOT NULL,
  day          DATE NOT NULL,
  hsk_level    SMALLINT NOT NULL CHECK (hsk_level BETWEEN 1 AND 9),

  hanzi        TEXT NOT NULL,                -- Mò Mò's diary text (1-3 sentences)
  pinyin       TEXT NOT NULL,                -- aligned pinyin with tone marks
  english      TEXT NOT NULL,                -- short gloss
  mood         TEXT NOT NULL CHECK (mood IN ('happy','curious','thinking','sleepy','playful')),

  vocab_used   JSONB NOT NULL DEFAULT '[]',  -- [{ hanzi, pinyin, english }]
  tiny_detail  TEXT,                          -- "a leaf", "a sound", "a dream" — the thing Mò Mò noticed

  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (device_id, day)
);

CREATE INDEX IF NOT EXISTS momo_diary_device_day_idx
  ON momo_diary_entries (device_id, day DESC);

ALTER TABLE momo_diary_entries ENABLE ROW LEVEL SECURITY;

-- Mirrors the regular diary table policy: API route uses service role.
CREATE POLICY "Public insert momo diary"
  ON momo_diary_entries FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public read momo diary"
  ON momo_diary_entries FOR SELECT
  USING (true);
