-- Advanced Analytics and History Schema for Siyah Beyaz FM

-- 1. Player Career Statistics
-- Tracks long-term performance across seasons
CREATE TABLE IF NOT EXISTS player_career_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id TEXT NOT NULL, -- Logical ID of the player
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  season_id UUID, -- Optional: Link to a specific season if season history is kept
  total_matches INTEGER DEFAULT 0,
  total_goals INTEGER DEFAULT 0,
  total_assists INTEGER DEFAULT 0,
  total_minutes INTEGER DEFAULT 0,
  avg_rating NUMERIC(4,2) DEFAULT 0.00,
  clean_sheets INTEGER DEFAULT 0,
  yellow_cards INTEGER DEFAULT 0,
  red_cards INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Training Logs
-- Tracks the history and effectiveness of training sessions
CREATE TABLE IF NOT EXISTS training_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  session_type TEXT NOT NULL, -- 'morning', 'afternoon'
  focus_area TEXT, -- 'tactical', 'technical', 'physical'
  efficiency_score NUMERIC(5,2),
  affected_players_count INTEGER,
  stats_delta JSONB DEFAULT '{}', -- Summary of stats gained (e.g., {"speed": 5, "passing": 10})
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Analytics and History Schema

-- ... previous tables ...

-- 3. Market History
-- Tracks realized transfers for price analysis
CREATE TABLE IF NOT EXISTS market_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  player_rating INTEGER,
  seller_id UUID,
  buyer_id UUID,
  price BIGINT NOT NULL,
  transaction_type TEXT DEFAULT 'sale', -- 'sale', 'auction', 'free'
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS for all
ALTER TABLE player_career_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all on career stats" ON player_career_stats;
CREATE POLICY "Allow all on career stats" ON player_career_stats FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all on training logs" ON training_logs;
CREATE POLICY "Allow all on training logs" ON training_logs FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all on market history" ON market_history;
CREATE POLICY "Allow all on market history" ON market_history FOR ALL USING (true) WITH CHECK (true);

-- Indexes for data retrieval
CREATE INDEX IF NOT EXISTS idx_career_player_id ON player_career_stats(player_id);
CREATE INDEX IF NOT EXISTS idx_career_profile_id ON player_career_stats(profile_id);
CREATE INDEX IF NOT EXISTS idx_training_profile_id ON training_logs(profile_id);
CREATE INDEX IF NOT EXISTS idx_market_history_player ON market_history(player_id);

-- Function to handle atomic accumulation of player career stats
CREATE OR REPLACE FUNCTION accumulate_career_stats(stats_data JSONB)
RETURNS VOID AS $$
DECLARE
    stat_item RECORD;
BEGIN
    FOR stat_item IN SELECT * FROM jsonb_array_elements(stats_data) LOOP
        INSERT INTO player_career_stats (
            player_id, 
            profile_id, 
            total_matches, 
            total_goals, 
            total_assists, 
            avg_rating,
            yellow_cards,
            red_cards
        )
        VALUES (
            (stat_item.value->>'player_id'),
            (stat_item.value->>'profile_id')::UUID,
            1,
            (stat_item.value->>'total_goals')::INTEGER,
            (stat_item.value->>'total_assists')::INTEGER,
            (stat_item.value->>'avg_rating')::NUMERIC,
            (stat_item.value->>'yellow_cards')::INTEGER,
            (stat_item.value->>'red_cards')::INTEGER
        )
        ON CONFLICT (player_id) -- Assuming player_id is unique across history or use (player_id, profile_id)
        DO UPDATE SET
            total_matches = player_career_stats.total_matches + 1,
            total_goals = player_career_stats.total_goals + EXCLUDED.total_goals,
            total_assists = player_career_stats.total_assists + EXCLUDED.total_assists,
            avg_rating = (player_career_stats.avg_rating * player_career_stats.total_matches + EXCLUDED.avg_rating) / (player_career_stats.total_matches + 1),
            yellow_cards = player_career_stats.yellow_cards + EXCLUDED.yellow_cards,
            red_cards = player_career_stats.red_cards + EXCLUDED.red_cards,
            updated_at = now();
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- To make ON CONFLICT work, we need a unique constraint on player_id
ALTER TABLE player_career_stats ADD CONSTRAINT unique_player_career UNIQUE (player_id);
