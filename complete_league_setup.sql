-- SEASON AND FIXTURE INITIALIZER SQL - ROBUST VERSION
-- Run this in your Supabase SQL Editor.

-- 1. CLEANUP (Force structure by dropping old tables if they exist)
DROP TABLE IF EXISTS fixtures CASCADE;
DROP TABLE IF EXISTS league_standings CASCADE;
DROP TABLE IF EXISTS seasons CASCADE;
DROP TABLE IF EXISTS league_teams CASCADE;
DROP TABLE IF EXISTS leagues CASCADE;

-- 2. RE-CREATE TABLES (Robust Schema)
-- Using TEXT for profile_id to avoid "uuid vs text" mismatch with profiles table
CREATE TABLE leagues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  tier INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE league_teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id UUID REFERENCES leagues(id) ON DELETE CASCADE,
  profile_id TEXT, -- Not using REFERENCES here to avoid type mismatch issues, or we use a trigger/manual sync
  name TEXT NOT NULL,
  color TEXT DEFAULT '#ffffff',
  strength INTEGER DEFAULT 70,
  is_npc BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Optional: If you want the FK and are SURE about the type, uncomment one:
-- ALTER TABLE league_teams ADD CONSTRAINT fk_profile FOREIGN KEY (profile_id) REFERENCES profiles(id);

CREATE TABLE seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id UUID REFERENCES leagues(id) ON DELETE CASCADE,
  year TEXT NOT NULL,
  start_date DATE NOT NULL,
  current_tur INTEGER DEFAULT 1,
  is_finished BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE fixtures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id UUID REFERENCES seasons(id) ON DELETE CASCADE,
  league_id UUID REFERENCES leagues(id) ON DELETE CASCADE,
  tur INTEGER NOT NULL,
  home_team_id UUID REFERENCES league_teams(id),
  away_team_id UUID REFERENCES league_teams(id),
  match_date DATE NOT NULL,
  match_time TEXT NOT NULL,
  status TEXT DEFAULT 'scheduled',
  home_score INTEGER DEFAULT 0,
  away_score INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE league_standings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id UUID REFERENCES seasons(id) ON DELETE CASCADE,
  team_id UUID REFERENCES league_teams(id) ON DELETE CASCADE,
  played INTEGER DEFAULT 0,
  won INTEGER DEFAULT 0,
  drawn INTEGER DEFAULT 0,
  lost INTEGER DEFAULT 0,
  gf INTEGER DEFAULT 0,
  ga INTEGER DEFAULT 0,
  gd INTEGER DEFAULT 0,
  points INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. INITIAL DATA INSERTION
INSERT INTO leagues (id, name, tier) VALUES
('11111111-1111-1111-1111-111111111111', '1. Lig', 1),
('22222222-2222-2222-2222-222222222222', '2. Lig', 2),
('33333333-3333-3333-3333-333333333333', '3. Lig', 3),
('44444444-4444-4444-4444-444444444444', '4. Lig', 4);

-- 4. INSERT NPC TEAMS
INSERT INTO league_teams (league_id, name, strength, is_npc) VALUES
('11111111-1111-1111-1111-111111111111', 'Kartal Gücü', 85, true),
('11111111-1111-1111-1111-111111111111', 'Aslan United', 84, true),
('11111111-1111-1111-1111-111111111111', 'Kanarya City', 83, true),
('11111111-1111-1111-1111-111111111111', 'Fırtına FC', 82, true),
('11111111-1111-1111-1111-111111111111', 'Boğaz Spor', 80, true),
('11111111-1111-1111-1111-111111111111', 'Yıldızlar Birliği', 79, true),
('11111111-1111-1111-1111-111111111111', 'Anadolu Kartalı', 78, true),
('11111111-1111-1111-1111-111111111111', 'Sahil Belediye', 77, true),
('11111111-1111-1111-1111-111111111111', 'İç Anadolu FC', 76, true),
('11111111-1111-1111-1111-111111111111', 'Akdeniz Spor', 75, true),
('11111111-1111-1111-1111-111111111111', 'Ege United', 74, true),
('11111111-1111-1111-1111-111111111111', 'Marmara Gücü', 73, true),
('11111111-1111-1111-1111-111111111111', 'Zirve Spor', 72, true),
('11111111-1111-1111-1111-111111111111', 'Güneşli City', 71, true),
('11111111-1111-1111-1111-111111111111', 'Mavi Liman', 70, true),
('11111111-1111-1111-1111-111111111111', 'Altınordu Yıldız', 69, true),
('11111111-1111-1111-1111-111111111111', 'Demir Spor', 68, true),
('11111111-1111-1111-1111-111111111111', 'Kuzey Gücü', 67, true);

-- 5. LINK CURRENT USERS
DO $$
DECLARE
    r RECORD;
    l_team_to_replace UUID;
BEGIN
    FOR r IN SELECT id, team_name FROM profiles LOOP
        SELECT id INTO l_team_to_replace FROM league_teams 
        WHERE league_id = '11111111-1111-1111-1111-111111111111' 
        AND is_npc = true 
        AND profile_id IS NULL -- Only take available NPC slots
        ORDER BY strength ASC LIMIT 1;
        
        IF l_team_to_replace IS NOT NULL THEN
            UPDATE league_teams SET 
                profile_id = r.id, 
                name = r.team_name, 
                is_npc = false
            WHERE id = l_team_to_replace;
        END IF;
    END LOOP;
END;
$$;

-- 6. SET UP SEASON (From last Monday)
INSERT INTO seasons (id, league_id, year, start_date) 
VALUES ('55555555-5555-5555-5555-555555555555', '11111111-1111-1111-1111-111111111111', '2025/26', '2026-05-04');

-- 7. DEFINE FIXTURE GENERATOR FUNCTION
CREATE OR REPLACE FUNCTION generate_league_fixtures(p_season_id UUID)
RETURNS VOID AS $func$
DECLARE
    l_league_id UUID;
    l_teams UUID[];
    l_num_teams INTEGER;
    l_num_rounds INTEGER;
    l_round INTEGER;
    l_match INTEGER;
    l_home_idx INTEGER;
    l_away_idx INTEGER;
    l_home_id UUID;
    l_away_id UUID;
    l_start_date DATE;
    l_current_match_date DATE;
    l_match_time TEXT;
    l_temp_idx INTEGER;
BEGIN
    SELECT league_id, start_date INTO l_league_id, l_start_date FROM seasons WHERE id = p_season_id;
    SELECT array_agg(id) INTO l_teams FROM league_teams WHERE league_id = l_league_id;
    l_num_teams := array_length(l_teams, 1);
    l_num_rounds := (l_num_teams - 1) * 2;
    
    FOR l_round IN 1..l_num_rounds LOOP
        FOR l_match IN 0..(l_num_teams / 2 - 1) LOOP
            IF l_round <= (l_num_teams - 1) THEN
                l_home_idx := (l_round + l_match) % (l_num_teams - 1);
                l_away_idx := (l_num_teams - 1 - l_match + l_round) % (l_num_teams - 1);
                IF l_match = 0 THEN l_home_idx := l_num_teams - 1; END IF;
            ELSE
                l_home_idx := ((l_round - (l_num_teams - 1)) + l_match) % (l_num_teams - 1);
                l_away_idx := (l_num_teams - 1 - l_match + (l_round - (l_num_teams - 1))) % (l_num_teams - 1);
                IF l_match = 0 THEN l_home_idx := l_num_teams - 1; END IF;
                -- Swap
                l_temp_idx := l_home_idx;
                l_home_idx := l_away_idx;
                l_away_idx := l_temp_idx;
            END IF;
            
            l_home_id := l_teams[l_home_idx + 1];
            l_away_id := l_teams[l_away_idx + 1];
            
            l_current_match_date := l_start_date + ((l_round - 1) * 7) + (l_match / 2);
            l_match_time := CASE WHEN l_match % 2 = 0 THEN '12:00' ELSE '18:00' END;
            
            INSERT INTO fixtures (season_id, league_id, tur, home_team_id, away_team_id, match_date, match_time)
            VALUES (p_season_id, l_league_id, l_round, l_home_id, l_away_id, l_current_match_date, l_match_time);
        END LOOP;
    END LOOP;

    INSERT INTO league_standings (season_id, team_id)
    SELECT p_season_id, t.id FROM league_teams t WHERE t.league_id = l_league_id;
END;
$func$ LANGUAGE plpgsql;

-- 8. RUN GENERATOR
SELECT generate_league_fixtures('55555555-5555-5555-5555-555555555555');

-- 9. SIMULATE PAST MATCHES (Everything before today)
UPDATE fixtures SET
    status = 'finished',
    home_score = floor(random() * 4),
    away_score = floor(random() * 4)
WHERE season_id = '55555555-5555-5555-5555-555555555555'
AND (match_date < CURRENT_DATE);

-- 10. UPDATE STANDINGS
DO $$
DECLARE
    f RECORD;
BEGIN
    -- Reset standings first to avoid double counting if re-run
    UPDATE league_standings SET 
        played = 0, won = 0, drawn = 0, lost = 0, 
        gf = 0, ga = 0, gd = 0, points = 0 
    WHERE season_id = '55555555-5555-5555-5555-555555555555';

    FOR f IN SELECT * FROM fixtures WHERE season_id = '55555555-5555-5555-5555-555555555555' AND status = 'finished' LOOP
        UPDATE league_standings SET
            played = played + 1,
            gf = gf + f.home_score,
            ga = ga + f.away_score,
            won = won + CASE WHEN f.home_score > f.away_score THEN 1 ELSE 0 END,
            drawn = drawn + CASE WHEN f.home_score = f.away_score THEN 1 ELSE 0 END,
            lost = lost + CASE WHEN f.home_score < f.away_score THEN 1 ELSE 0 END,
            points = points + CASE WHEN f.home_score > f.away_score THEN 3 WHEN f.home_score = f.away_score THEN 1 ELSE 0 END
        WHERE team_id = f.home_team_id AND season_id = f.season_id;

        UPDATE league_standings SET
            played = played + 1,
            gf = gf + f.away_score,
            ga = ga + f.home_score,
            won = won + CASE WHEN f.away_score > f.home_score THEN 1 ELSE 0 END,
            drawn = drawn + CASE WHEN f.away_score = f.home_score THEN 1 ELSE 0 END,
            lost = lost + CASE WHEN f.away_score < f.home_score THEN 1 ELSE 0 END,
            points = points + CASE WHEN f.away_score > f.home_score THEN 3 WHEN f.away_score = f.home_score THEN 1 ELSE 0 END
        WHERE team_id = f.away_team_id AND season_id = f.season_id;
    END LOOP;

    -- Update Goal Difference (GD) for everyone
    UPDATE league_standings SET gd = gf - ga WHERE season_id = '55555555-5555-5555-5555-555555555555';
END;
$$;

