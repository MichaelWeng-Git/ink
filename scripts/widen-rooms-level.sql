-- Widen the rooms.level CHECK constraint from 1-4 to 1-9 so users on
-- HSK 5-9 (via the placement test) can host rooms with their actual
-- level instead of being clamped down to 4 by the API.
--
-- Run this once in Supabase SQL Editor. Safe to re-run — uses IF EXISTS.

ALTER TABLE rooms DROP CONSTRAINT IF EXISTS rooms_level_check;
ALTER TABLE rooms ADD CONSTRAINT rooms_level_check CHECK (level >= 1 AND level <= 9);
