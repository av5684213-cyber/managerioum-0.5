-- SQL to initialize 4 leagues with 18 unique teams each
-- Run this in your Supabase SQL Editor

-- 0. Ensure columns exist (just in case they were missing)
ALTER TABLE league_teams ADD COLUMN IF NOT EXISTS league_id UUID;
ALTER TABLE league_teams ADD COLUMN IF NOT EXISTS is_npc BOOLEAN DEFAULT true;

-- 1. Create Leagues
INSERT INTO leagues (id, name, tier) VALUES
('11111111-1111-1111-1111-111111111111', '1. Lig', 1),
('22222222-2222-2222-2222-222222222222', '2. Lig', 2),
('33333333-3333-3333-3333-333333333333', '3. Lig', 3),
('44444444-4444-4444-4444-444444444444', '4. Lig', 4)
ON CONFLICT (id) DO NOTHING;

-- Cleanup existing teams to avoid duplicates
DELETE FROM league_teams WHERE is_npc = true;

-- 2. Create Teams for 1. Lig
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

-- 3. Create Teams for 2. Lig
INSERT INTO league_teams (league_id, name, strength, is_npc) VALUES
('22222222-2222-2222-2222-222222222222', 'Körfez City', 75, true),
('22222222-2222-2222-2222-222222222222', 'Yeşil Vadi', 74, true),
('22222222-2222-2222-2222-222222222222', 'Çınar Spor', 73, true),
('22222222-2222-2222-2222-222222222222', 'Gümüş Ok', 72, true),
('22222222-2222-2222-2222-222222222222', 'Yıldırım United', 71, true),
('22222222-2222-2222-2222-222222222222', 'Fırtına 1923', 70, true),
('22222222-2222-2222-2222-222222222222', 'Başkent Akademi', 69, true),
('22222222-2222-2222-2222-222222222222', 'Ovada City', 68, true),
('22222222-2222-2222-2222-222222222222', 'Dağ United', 67, true),
('22222222-2222-2222-2222-222222222222', 'Liman Spor', 66, true),
('22222222-2222-2222-2222-222222222222', 'Sanayi Gücü', 65, true),
('22222222-2222-2222-2222-222222222222', 'Demir Bilek', 64, true),
('22222222-2222-2222-2222-222222222222', 'Altın Patiler', 63, true),
('22222222-2222-2222-2222-222222222222', 'Gölge Spor', 62, true),
('22222222-2222-2222-2222-222222222222', 'Işık City', 61, true),
('22222222-2222-2222-2222-222222222222', 'Gece United', 60, true),
('22222222-2222-2222-2222-222222222222', 'Toprak FC', 59, true),
('22222222-2222-2222-2222-222222222222', 'Rüzgar Spor', 58, true);

-- 4. Create Teams for 3. Lig
INSERT INTO league_teams (league_id, name, strength, is_npc) VALUES
('33333333-3333-3333-3333-333333333333', 'Buzul United', 65, true),
('33333333-3333-3333-3333-333333333333', 'Lav Spor', 64, true),
('33333333-3333-3333-3333-333333333333', 'Kutup City', 63, true),
('33333333-3333-3333-3333-333333333333', 'Kumral FC', 62, true),
('33333333-3333-3333-3333-333333333333', 'Çöl United', 61, true),
('33333333-3333-3333-3333-333333333333', 'Vaha Spor', 60, true),
('33333333-3333-3333-3333-333333333333', 'Derin Su City', 59, true),
('33333333-3333-3333-3333-333333333333', 'Zeytin Spor', 58, true),
('33333333-3333-3333-3333-333333333333', 'Üzüm United', 57, true),
('33333333-3333-3333-3333-333333333333', 'Pamuk FC', 56, true),
('33333333-3333-3333-3333-333333333333', 'İpek City', 55, true),
('33333333-3333-3333-3333-333333333333', 'Keten Spor', 54, true),
('33333333-3333-3333-3333-333333333333', 'Dantel United', 53, true),
('33333333-3333-3333-3333-333333333333', 'Nakış Spor', 52, true),
('33333333-3333-3333-3333-333333333333', 'Boya City', 51, true),
('33333333-3333-3333-3333-333333333333', 'Fırça FC', 50, true),
('33333333-3333-3333-3333-333333333333', 'Tuval United', 49, true),
('33333333-3333-3333-3333-333333333333', 'Sergi Spor', 48, true);

-- 5. Create Teams for 4. Lig
INSERT INTO league_teams (league_id, name, strength, is_npc) VALUES
('44444444-4444-4444-4444-444444444444', 'Yaz United', 55, true),
('44444444-4444-4444-4444-444444444444', 'Kış Spor', 54, true),
('44444444-4444-4444-4444-444444444444', 'Bahar City', 53, true),
('44444444-4444-4444-4444-444444444444', 'Güz FC', 52, true),
('44444444-4444-4444-4444-444444444444', 'Mevsim United', 51, true),
('44444444-4444-4444-4444-444444444444', 'Zaman Spor', 50, true),
('44444444-4444-4444-4444-444444444444', 'Saat City', 49, true),
('44444444-4444-4444-4444-444444444444', 'Dakika FC', 48, true),
('44444444-4444-4444-4444-444444444444', 'Saniye United', 47, true),
('44444444-4444-4444-4444-444444444444', 'An Spor', 46, true),
('44444444-4444-4444-4444-444444444444', 'Rüya City', 45, true),
('44444444-4444-4444-4444-444444444444', 'Gerçek FC', 44, true),
('44444444-4444-4444-4444-444444444444', 'Hayal United', 43, true),
('44444444-4444-4444-4444-444444444444', 'Umut Spor', 42, true),
('44444444-4444-4444-4444-444444444444', 'Barış City', 41, true),
('44444444-4444-4444-4444-444444444444', 'Sevgi FC', 40, true),
('44444444-4444-4444-4444-444444444444', 'Dost United', 39, true),
('44444444-4444-4444-4444-444444444444', 'Kardeş Spor', 38, true);


-- Note: You should trigger fixtures generation via API or manually creating a season first.
