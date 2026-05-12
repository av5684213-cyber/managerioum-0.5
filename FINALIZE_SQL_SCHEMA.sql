-- FINAL PRODUCTION SCHEMA
-- This script adds detailed attributes and ensures no dependency errors

-- 1. DROP DEPENDENT VIEWS FIRST
DROP VIEW IF EXISTS watchlist_details;

-- 2. ALTER TABLE players - add all detailed columns if missing
DO $$ 
BEGIN 
    -- Technical
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='finishing') THEN ALTER TABLE players ADD COLUMN finishing INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='dribbling') THEN ALTER TABLE players ADD COLUMN dribbling INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='first_touch') THEN ALTER TABLE players ADD COLUMN first_touch INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='crossing') THEN ALTER TABLE players ADD COLUMN crossing INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='marking') THEN ALTER TABLE players ADD COLUMN marking INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='tackling_detailed') THEN ALTER TABLE players ADD COLUMN tackling_detailed INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='technique') THEN ALTER TABLE players ADD COLUMN technique INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='long_shots') THEN ALTER TABLE players ADD COLUMN long_shots INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='off_the_ball') THEN ALTER TABLE players ADD COLUMN off_the_ball INTEGER DEFAULT 30; END IF;
    
    -- Mental
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='aggression') THEN ALTER TABLE players ADD COLUMN aggression INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='bravery') THEN ALTER TABLE players ADD COLUMN bravery INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='work_rate') THEN ALTER TABLE players ADD COLUMN work_rate INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='decisions') THEN ALTER TABLE players ADD COLUMN decisions INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='determination') THEN ALTER TABLE players ADD COLUMN determination INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='concentration') THEN ALTER TABLE players ADD COLUMN concentration INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='leadership') THEN ALTER TABLE players ADD COLUMN leadership INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='anticipation') THEN ALTER TABLE players ADD COLUMN anticipation INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='flair') THEN ALTER TABLE players ADD COLUMN flair INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='positioning') THEN ALTER TABLE players ADD COLUMN positioning INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='composure') THEN ALTER TABLE players ADD COLUMN composure INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='teamwork') THEN ALTER TABLE players ADD COLUMN teamwork INTEGER DEFAULT 30; END IF;
    
    -- Physical
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='acceleration') THEN ALTER TABLE players ADD COLUMN acceleration INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='agility') THEN ALTER TABLE players ADD COLUMN agility INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='balance') THEN ALTER TABLE players ADD COLUMN balance INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='jumping') THEN ALTER TABLE players ADD COLUMN jumping INTEGER DEFAULT 30; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='left_foot_detailed') THEN ALTER TABLE players ADD COLUMN left_foot_detailed INTEGER DEFAULT 50; END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='players' AND column_name='right_foot_detailed') THEN ALTER TABLE players ADD COLUMN right_foot_detailed INTEGER DEFAULT 50; END IF;

END $$;

-- 3. RECREATE VIEW
CREATE OR REPLACE VIEW watchlist_details AS
SELECT w.*, p.name as player_name, p.rating, p.position, p.age, p.team_name as current_club
FROM watchlist w
JOIN players p ON w.player_id = p.id;
