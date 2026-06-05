-- Ink · Multiplayer rooms (Kahoot-style)
-- Run this in your Supabase SQL editor AFTER schema.sql.

-- ============================================================================
-- 1. rooms
-- ============================================================================
CREATE TABLE IF NOT EXISTS rooms (
  code         TEXT PRIMARY KEY CHECK (code ~ '^[0-9]{6}$'),
  host_device  TEXT NOT NULL,
  level        INTEGER NOT NULL CHECK (level BETWEEN 1 AND 4),
  type         TEXT NOT NULL CHECK (type IN ('vocab','reading','writing','mixed')),
  status       TEXT NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby','playing','done')),
  started_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS rooms_created_idx ON rooms (created_at DESC);

ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;

-- Anyone with the code can read (no enumeration since code is the PK).
CREATE POLICY "Public read rooms"
  ON rooms FOR SELECT
  USING (true);

-- Writes only through the service-role API routes.

-- ============================================================================
-- 2. room_players
-- ============================================================================
CREATE TABLE IF NOT EXISTS room_players (
  room_code    TEXT NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
  device_id    TEXT NOT NULL,
  display_name TEXT NOT NULL CHECK (length(display_name) BETWEEN 1 AND 32),
  score        INTEGER NOT NULL DEFAULT 0,
  correct      INTEGER NOT NULL DEFAULT 0,
  finished_at  TIMESTAMPTZ,
  joined_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (room_code, device_id)
);

CREATE INDEX IF NOT EXISTS room_players_room_idx ON room_players (room_code);

ALTER TABLE room_players ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read room_players"
  ON room_players FOR SELECT
  USING (true);
