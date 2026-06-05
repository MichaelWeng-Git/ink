-- Ink · Handwriting submissions schema
-- Run this in your Supabase SQL editor after creating the project.

-- ============================================================================
-- 1. Storage bucket
-- ============================================================================
-- Create the bucket via the Supabase dashboard or SQL:
-- (run as service_role)
INSERT INTO storage.buckets (id, name, public)
VALUES ('handwriting', 'handwriting', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('tts', 'tts', true)
ON CONFLICT (id) DO NOTHING;

-- Public read; only the inserter can delete via the API route.
CREATE POLICY "Public read handwriting"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'handwriting');

CREATE POLICY "Anyone can upload handwriting"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'handwriting');

-- ============================================================================
-- 2. Submissions table
-- ============================================================================
CREATE TABLE IF NOT EXISTS submissions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hanzi       TEXT NOT NULL,                           -- target character(s)
  display_name TEXT NOT NULL CHECK (length(display_name) BETWEEN 1 AND 32),
  image_path  TEXT NOT NULL,                           -- path inside the bucket
  image_url   TEXT NOT NULL,                           -- public URL

  -- Scoring (filled in by /api/score)
  score                  INTEGER CHECK (score BETWEEN 0 AND 100),
  score_recognition      INTEGER CHECK (score_recognition BETWEEN 0 AND 100),
  score_balance          INTEGER CHECK (score_balance BETWEEN 0 AND 100),
  score_strokes          INTEGER CHECK (score_strokes BETWEEN 0 AND 100),
  feedback               TEXT,
  scored_at              TIMESTAMPTZ,

  -- Cached vote counts (kept in sync via trigger)
  upvotes     INTEGER NOT NULL DEFAULT 0,
  flagged     BOOLEAN NOT NULL DEFAULT false,

  -- Anti-spam: client-supplied salted device id (no auth)
  device_id   TEXT NOT NULL,

  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS submissions_hanzi_idx        ON submissions (hanzi);
CREATE INDEX IF NOT EXISTS submissions_score_idx        ON submissions (score DESC);
CREATE INDEX IF NOT EXISTS submissions_upvotes_idx      ON submissions (upvotes DESC);
CREATE INDEX IF NOT EXISTS submissions_created_idx      ON submissions (created_at DESC);
CREATE INDEX IF NOT EXISTS submissions_device_idx       ON submissions (device_id);

ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read"
  ON submissions FOR SELECT
  USING (NOT flagged);

CREATE POLICY "Public insert"
  ON submissions FOR INSERT
  WITH CHECK (true);

-- ============================================================================
-- 3. Votes table
-- ============================================================================
CREATE TABLE IF NOT EXISTS votes (
  submission_id UUID REFERENCES submissions(id) ON DELETE CASCADE,
  device_id     TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (submission_id, device_id)
);

ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read votes"
  ON votes FOR SELECT
  USING (true);

CREATE POLICY "Public insert votes"
  ON votes FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public delete own votes"
  ON votes FOR DELETE
  USING (true);  -- the API gates by device_id

-- Maintain submissions.upvotes as a denormalized counter
CREATE OR REPLACE FUNCTION sync_upvotes() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE submissions SET upvotes = upvotes + 1 WHERE id = NEW.submission_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE submissions SET upvotes = GREATEST(0, upvotes - 1) WHERE id = OLD.submission_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS votes_sync_upvotes ON votes;
CREATE TRIGGER votes_sync_upvotes
  AFTER INSERT OR DELETE ON votes
  FOR EACH ROW EXECUTE FUNCTION sync_upvotes();

-- ============================================================================
-- 4. Convenience views
-- ============================================================================
CREATE OR REPLACE VIEW leaderboard_all_time AS
  SELECT id, hanzi, display_name, image_url, score, upvotes, created_at
  FROM submissions
  WHERE NOT flagged AND score IS NOT NULL
  ORDER BY score DESC, upvotes DESC, created_at DESC;

CREATE OR REPLACE VIEW leaderboard_week AS
  SELECT id, hanzi, display_name, image_url, score, upvotes, created_at
  FROM submissions
  WHERE NOT flagged
    AND score IS NOT NULL
    AND created_at >= now() - INTERVAL '7 days'
  ORDER BY score DESC, upvotes DESC, created_at DESC;

-- ============================================================================
-- 5. user_progress — synced cross-device progress (signed-in only)
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_progress (
  user_id     UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own progress"
  ON user_progress FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users upsert own progress"
  ON user_progress FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users update own progress"
  ON user_progress FOR UPDATE
  USING (user_id = auth.uid());
