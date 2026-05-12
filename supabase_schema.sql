-- Supabase Schema for Siyah Beyaz FM (PERMISSIVE MODE)
-- Run this in your Supabase SQL Editor to bypass all permission blocks.

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY DEFAULT auth.uid()::text,
  team_name TEXT,
  manager_name TEXT DEFAULT 'Manager',
  money BIGINT DEFAULT 100000000,
  mg_coins BIGINT DEFAULT 150,
  current_day INTEGER DEFAULT 1,
  reputation INTEGER DEFAULT 50,
  stadium_capacity INTEGER DEFAULT 5000,
  ticket_price INTEGER DEFAULT 20,
  academy_level INTEGER DEFAULT 1,
  academy_extra_slots BOOLEAN DEFAULT false,
  region TEXT DEFAULT 'tr',
  active_upgrade_type TEXT DEFAULT NULL, -- 'stadium' or 'academy'
  active_upgrade_id TEXT DEFAULT NULL, -- the id of the specific upgrade
  active_upgrade_finish_day INTEGER DEFAULT NULL,
  stadium_upgrades JSONB DEFAULT '{}', -- mapping upgrade_id to level
  team_stats JSONB DEFAULT '{}',
  active_slots TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all on profiles" ON profiles;
CREATE POLICY "Allow all on profiles" ON profiles FOR ALL USING (true) WITH CHECK (true);

-- 2. Players Table
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  profile_id TEXT,
  name TEXT,
  position TEXT,
  rating INTEGER,
  potential INTEGER,
  hidden_potential INTEGER,
  age INTEGER,
  height INTEGER,
  weight INTEGER,
  nation TEXT DEFAULT 'Turkey',
  salary BIGINT,
  personality TEXT,
  speed INTEGER,
  power INTEGER,
  passing INTEGER,
  shooting INTEGER,
  defending INTEGER,
  vision INTEGER,
  control INTEGER,
  form INTEGER,
  cond INTEGER,
  archetype TEXT,
  preferred_foot TEXT,
  play_style TEXT,
  market_value BIGINT,
  scouted BOOLEAN DEFAULT false,
  scouting_stars INTEGER DEFAULT 0,
  scouting_count INTEGER DEFAULT 0,
  goals INTEGER DEFAULT 0,
  assists INTEGER DEFAULT 0,
  last_match_rating NUMERIC DEFAULT 6.0,
  team_name TEXT,
  klt INTEGER,
  klc INTEGER,
  tk INTEGER,
  pas INTEGER,
  sut INTEGER,
  kfa INTEGER,
  hiz INTEGER,
  guc INTEGER,
  alg INTEGER,
  top INTEGER,
  traits TEXT[] DEFAULT '{}',
  neg_traits TEXT[] DEFAULT '{}',
  personality_traits TEXT[] DEFAULT '{}',
  trait_levels JSONB DEFAULT '{}',
  is_retiring BOOLEAN DEFAULT false,
  is_legend BOOLEAN DEFAULT false,
  injury TEXT,
  style_levels JSONB DEFAULT '{}',
  determination INTEGER DEFAULT 50,
  concentration INTEGER DEFAULT 50,
  leadership INTEGER DEFAULT 50,
  anticipation INTEGER DEFAULT 50,
  flair INTEGER DEFAULT 50,
  positioning INTEGER DEFAULT 50,
  composure INTEGER DEFAULT 50,
  teamwork INTEGER DEFAULT 50,
  workrate INTEGER DEFAULT 50,
  aggression INTEGER DEFAULT 50,
  bravery INTEGER DEFAULT 50,
  decisions INTEGER DEFAULT 50,
  photo_url TEXT,
  goal_stats JSONB DEFAULT '{}',
  save_stats JSONB DEFAULT '{}',
  is_starter BOOLEAN DEFAULT false,
  squad_no INTEGER,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE players ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all on players" ON players;
CREATE POLICY "Allow all on players" ON players FOR ALL USING (true) WITH CHECK (true);

-- 3. Transfer Market Table
CREATE TABLE IF NOT EXISTS transfer_market (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id TEXT,
  seller_id TEXT, 
  seller_name TEXT,
  price BIGINT,
  current_bid BIGINT,
  highest_bidder_id TEXT,
  highest_bidder_name TEXT,
  min_price BIGINT,
  max_price BIGINT,
  player_data JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ
);

ALTER TABLE transfer_market ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all on market" ON transfer_market;
CREATE POLICY "Allow all on market" ON transfer_market FOR ALL USING (true) WITH CHECK (true);

-- 4. Match History Table
CREATE TABLE IF NOT EXISTS match_history (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT,
  home_team TEXT,
  away_team TEXT,
  score TEXT,
  match_data JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Friendly Match History
CREATE TABLE IF NOT EXISTS friendly_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  home_team_id TEXT REFERENCES profiles(id),
  away_team_id TEXT REFERENCES profiles(id),
  home_score INTEGER DEFAULT 0,
  away_score INTEGER DEFAULT 0,
  match_data JSONB DEFAULT '{}',
  played_at TIMESTAMPTZ DEFAULT now()
);

-- Friendly Match Queue
CREATE TABLE IF NOT EXISTS friendly_queue (
  user_id TEXT PRIMARY KEY REFERENCES profiles(id),
  joined_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '5 minutes')
);

-- Watchlist table
CREATE TABLE IF NOT EXISTS watchlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT REFERENCES profiles(id) ON DELETE CASCADE,
  player_id TEXT REFERENCES players(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, player_id)
);

ALTER TABLE match_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all on match_history" ON match_history;
CREATE POLICY "Allow all on match_history" ON match_history FOR ALL USING (true) WITH CHECK (true);

-- 5. League Systems
CREATE TABLE IF NOT EXISTS leagues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  tier INTEGER NOT NULL, -- 1: Süper Lig, 2: 1. Lig, etc.
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS league_teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id UUID REFERENCES leagues(id) ON DELETE CASCADE,
  profile_id TEXT REFERENCES profiles(id) ON DELETE SET NULL, -- NULL if NPC team
  name TEXT NOT NULL,
  color TEXT DEFAULT '#ffffff',
  strength INTEGER DEFAULT 70, -- 50-100 base power
  is_npc BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id UUID REFERENCES leagues(id) ON DELETE CASCADE,
  year TEXT NOT NULL, -- e.g. "2025/26"
  start_date DATE NOT NULL,
  current_tur INTEGER DEFAULT 1,
  is_finished BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fixtures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id UUID REFERENCES seasons(id) ON DELETE CASCADE,
  league_id UUID REFERENCES leagues(id) ON DELETE CASCADE,
  tur INTEGER NOT NULL, -- 1-34
  home_team_id UUID REFERENCES league_teams(id),
  away_team_id UUID REFERENCES league_teams(id),
  match_date DATE NOT NULL,
  match_time TEXT NOT NULL, -- "12:00" or "18:00"
  status TEXT DEFAULT 'scheduled', -- 'scheduled', 'live', 'finished', 'user_pending'
  home_score INTEGER DEFAULT 0,
  away_score INTEGER DEFAULT 0,
  scorers JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS league_standings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id UUID REFERENCES seasons(id) ON DELETE CASCADE,
  team_id UUID REFERENCES league_teams(id) ON DELETE CASCADE,
  played INTEGER DEFAULT 0,
  won INTEGER DEFAULT 0,
  drawn INTEGER DEFAULT 0,
  lost INTEGER DEFAULT 0,
  gf INTEGER DEFAULT 0, -- Goals For
  ga INTEGER DEFAULT 0, -- Goals Against
  gd INTEGER DEFAULT 0, -- Goal Difference
  points INTEGER DEFAULT 0,
  form TEXT[] DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tactics
CREATE TABLE IF NOT EXISTS active_tactics (
  id TEXT PRIMARY KEY REFERENCES profiles(id),
  formation TEXT DEFAULT '4-4-2',
  mentality INTEGER DEFAULT 3,
  pressing BOOLEAN DEFAULT false,
  passingStyle TEXT DEFAULT 'Karışık',
  intensity TEXT DEFAULT 'normal',
  lineHeight INTEGER DEFAULT 50,
  width INTEGER DEFAULT 50,
  aggression INTEGER DEFAULT 50,
  passingIntensity INTEGER DEFAULT 50,
  screenKeeper BOOLEAN DEFAULT false,
  wasteTime BOOLEAN DEFAULT false,
  playStyle TEXT DEFAULT 'dengeli',
  tempo TEXT DEFAULT 'normal',
  defensiveLine TEXT DEFAULT 'normal',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Training State
CREATE TABLE IF NOT EXISTS training_state (
  id TEXT PRIMARY KEY REFERENCES profiles(id),
  assignments JSONB DEFAULT '[]',
  coachQuality NUMERIC DEFAULT 1.0,
  lastSessionResults JSONB DEFAULT '{}',
  scouting JSONB DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Policies for all
ALTER TABLE active_tactics ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all on active_tactics" ON active_tactics FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on training_state" ON training_state FOR ALL USING (true) WITH CHECK (true);

-- Policies for all
ALTER TABLE leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE league_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE fixtures ENABLE ROW LEVEL SECURITY;
ALTER TABLE league_standings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on leagues" ON leagues FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on league_teams" ON league_teams FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on seasons" ON seasons FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on fixtures" ON fixtures FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on league_standings" ON league_standings FOR ALL USING (true) WITH CHECK (true);

-- 6. Helper Functions for Fixture Generation (Round Robin)
CREATE OR REPLACE FUNCTION generate_league_fixtures(p_season_id UUID)
RETURNS VOID AS $$
DECLARE
    l_league_id UUID;
    l_teams UUID[];
    l_num_teams INTEGER;
    l_num_rounds INTEGER;
    l_num_matches_per_round INTEGER;
    l_round INTEGER;
    l_match INTEGER;
    l_home_idx INTEGER;
    l_away_idx INTEGER;
    l_home_id UUID;
    l_away_id UUID;
    l_start_date DATE;
    l_current_match_date DATE;
    l_match_time TEXT;
    l_day_index INTEGER;
    l_week_index INTEGER;
    l_day_of_week INTEGER;
    l_temp UUID;
BEGIN
    -- Get league details
    SELECT league_id, start_date INTO l_league_id, l_start_date FROM seasons WHERE id = p_season_id;
    
    -- Get teams in league
    SELECT array_agg(id) INTO l_teams FROM league_teams WHERE league_id = l_league_id;
    l_num_teams := array_length(l_teams, 1);
    
    IF l_num_teams IS NULL OR l_num_teams < 2 THEN
        RETURN;
    END IF;
    
    IF l_num_teams % 2 != 0 THEN
        -- Safety: add a dummy index logic if odd, but usually 18 is expected
        l_num_rounds := l_num_teams * 2;
        l_num_matches_per_round := (l_num_teams + 1) / 2;
    ELSE
        l_num_rounds := (l_num_teams - 1) * 2;
        l_num_matches_per_round := l_num_teams / 2;
    END IF;
    
    -- Berger Table / Round Robin Algorithm
    FOR l_round IN 1..l_num_rounds LOOP
        -- Timing logic: 2 rounds per day (12:00 and 18:00), Mon-Fri
        -- l_round 1,2 = Mon; 3,4 = Tue; 5,6 = Wed; 7,8 = Thu; 9,10 = Fri.
        -- Rounds 1-10 = Week 1, 11-20 = Week 2, 21-30 = Week 3, 31-34 = Week 4.
        l_day_index := (l_round - 1) / 2; -- 0,0,1,1,2,2,3,3,4,4,5,5...
        l_week_index := l_day_index / 5;
        l_day_of_week := l_day_index % 5;
        l_current_match_date := l_start_date + (l_week_index * 7) + l_day_of_week;
        l_match_time := CASE WHEN l_round % 2 != 0 THEN '12:00' ELSE '18:00' END;

        FOR l_match IN 0..(l_num_matches_per_round - 1) LOOP
            -- Team indexing for round robin
            IF l_num_teams % 2 = 0 THEN
                IF l_round <= (l_num_teams - 1) THEN
                    -- First half
                    l_home_idx := (l_round + l_match) % (l_num_teams - 1);
                    l_away_idx := (l_num_teams - 1 - l_match + l_round) % (l_num_teams - 1);
                    IF l_match = 0 THEN l_home_idx := l_num_teams - 1; END IF;
                ELSE
                    -- Second half (reverse)
                    l_temp := (l_round - (l_num_teams - 1));
                    l_home_idx := (l_temp + l_match) % (l_num_teams - 1);
                    l_away_idx := (l_num_teams - 1 - l_match + l_temp) % (l_num_teams - 1);
                    IF l_match = 0 THEN l_home_idx := l_num_teams - 1; END IF;
                    l_temp := l_home_idx; l_home_idx := l_away_idx; l_away_idx := l_temp;
                END IF;
            ELSE
                -- Odd number of teams (Resting team logic)
                l_home_idx := (l_round + l_match) % l_num_teams;
                l_away_idx := (l_num_teams - 1 - l_match + l_round) % l_num_teams;
                -- If home_idx == away_idx, it means one team rests in that round
                IF l_home_idx = l_away_idx THEN CONTINUE; END IF;
            END IF;
            
            l_home_id := l_teams[l_home_idx + 1];
            l_away_id := l_teams[l_away_idx + 1];
            
            IF l_home_id IS NOT NULL AND l_away_id IS NOT NULL THEN
                INSERT INTO fixtures (season_id, league_id, tur, home_team_id, away_team_id, match_date, match_time)
                VALUES (p_season_id, l_league_id, l_round, l_home_id, l_away_id, l_current_match_date, l_match_time);
            END IF;
        END LOOP;
    END LOOP;
    
    -- Initialize Standings
    -- Delete first if exists for this season
    DELETE FROM league_standings WHERE season_id = p_season_id;
    INSERT INTO league_standings (season_id, team_id, played, won, drawn, lost, gf, ga, gd, points)
    SELECT p_season_id, t.id, 0, 0, 0, 0, 0, 0, 0, 0 FROM league_teams t WHERE t.league_id = l_league_id;
END;
$$ LANGUAGE plpgsql;

-- Season Finalization & Promotion/Relegation
CREATE OR REPLACE FUNCTION finalize_season(p_season_id UUID)
RETURNS VOID AS $$
DECLARE
    l_league_id UUID;
    l_tier INTEGER;
    l_champion_team_id UUID;
    l_relegated_team_id UUID;
    l_target_league_id UUID;
BEGIN
    -- Get league info
    SELECT league_id INTO l_league_id FROM seasons WHERE id = p_season_id;
    SELECT tier INTO l_tier FROM leagues WHERE id = l_league_id;
    
    -- Find Champion (Promotion)
    SELECT team_id INTO l_champion_team_id FROM league_standings 
    WHERE season_id = p_season_id 
    ORDER BY points DESC, gd DESC, gf DESC 
    LIMIT 1;
    
    -- Find Last Place (Relegation)
    SELECT team_id INTO l_relegated_team_id FROM league_standings 
    WHERE season_id = p_season_id 
    ORDER BY points ASC, gd ASC, gf ASC 
    LIMIT 1;
    
    -- Handle Promotion (If not in Tier 1)
    IF l_tier > 1 THEN
        SELECT id INTO l_target_league_id FROM leagues WHERE tier = l_tier - 1 LIMIT 1;
        IF l_target_league_id IS NOT NULL THEN
            UPDATE league_teams SET league_id = l_target_league_id WHERE id = l_champion_team_id;
        END IF;
    END IF;
    
    -- Handle Relegation (If not in Tier 4)
    IF l_tier < 4 THEN
        SELECT id INTO l_target_league_id FROM leagues WHERE tier = l_tier + 1 LIMIT 1;
        IF l_target_league_id IS NOT NULL THEN
            UPDATE league_teams SET league_id = l_target_league_id WHERE id = l_relegated_team_id;
        END IF;
    END IF;
    
    -- Mark season as finished
    UPDATE seasons SET is_finished = true WHERE id = p_season_id;
END;
$$ LANGUAGE plpgsql;
