/*
# Create arcade leaderboard scores table

1. New Tables
   - `scores`
     - `id` (uuid, primary key) - unique identifier for each score entry
     - `game_id` (text, not null) - which game the score belongs to (e.g. "snake")
     - `player_name` (text, not null) - the display name the player chose
     - `score` (integer, not null) - the numeric score achieved
     - `created_at` (timestamptz) - when the score was submitted

2. Security
   - Enable RLS on `scores`.
   - This is a public, single-tenant arcade with no sign-in. Scores are intentionally
     public/shared, so anyone (anon + authenticated) may read all scores and submit new ones.
   - Scores are append-only: there are no update or delete policies, so submitted
     scores cannot be modified or removed by clients.

3. Notes
   1. Indexes are added on (game_id, score desc) for fast per-game ranking queries and
      on (created_at desc) for the recent-activity feed.
*/

CREATE TABLE IF NOT EXISTS scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id text NOT NULL,
  player_name text NOT NULL,
  score integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_select_scores" ON scores;
CREATE POLICY "public_select_scores" ON scores FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_scores" ON scores;
CREATE POLICY "public_insert_scores" ON scores FOR INSERT
  TO anon, authenticated WITH CHECK (true);

CREATE INDEX IF NOT EXISTS scores_game_rank_idx ON scores (game_id, score DESC);
CREATE INDEX IF NOT EXISTS scores_created_at_idx ON scores (created_at DESC);