-- Logical Player Seeding for Siyah Beyaz FM
-- Attributes: Klc (GK), Tk (DEF), Pas (MID), Sut (FWD), Kfa (Heading), Hiz (Pace), Guc (Strength)
-- Klt: General Rating

-- 1. Elite Players (Rating 85-95)
INSERT INTO players (id, name, position, rating, klt, klc, tk, pas, sut, kfa, hiz, guc, alg, top, age, market_value, profile_id) VALUES
-- Goalkeepers
('p_gk_1', 'Bartlomiej', 'GK', 91, 91, 95, 79, 94, 69, 68, 92, 85, 90, 84, 37, 15000000, NULL),
('p_gk_2', 'Fernando Muslera', 'GK', 86, 86, 88, 45, 72, 35, 40, 65, 78, 90, 70, 39, 5000000, NULL),

-- Defenders
('p_def_1', 'Grigore', 'DEF', 94, 94, 30, 96, 93, 58, 93, 92, 93, 96, 91, 36, 12000000, NULL),
('p_def_2', 'Bo Kind', 'DEF', 94, 94, 34, 97, 95, 65, 91, 89, 95, 76, 86, 35, 11000000, NULL),
('p_def_3', 'Abdülkerim Bardakcı', 'DEF', 84, 84, 25, 87, 78, 62, 88, 72, 86, 85, 75, 30, 8000000, NULL),

-- Midfielders
('p_mid_1', 'Fredrik Midtsjø', 'MID', 91, 91, 30, 88, 96, 93, 87, 88, 86, 80, 82, 36, 14000000, NULL),
('p_mid_2', 'Orkun Kökçü', 'MID', 90, 90, 27, 85, 92, 87, 79, 92, 91, 80, 87, 30, 25000000, NULL),
('p_mid_3', 'Arda Güler', 'MID', 85, 85, 41, 78, 92, 80, 72, 81, 94, 87, 85, 21, 55000000, NULL),

-- Forwards
('p_fwd_1', 'Omer Abrahem', 'FWD', 94, 94, 17, 76, 94, 95, 94, 92, 93, 92, 93, 36, 20000000, NULL),
('p_fwd_2', 'Markus Sorsa', 'FWD', 90, 90, 30, 54, 71, 98, 90, 90, 76, 87, 81, 24, 35000000, NULL),
('p_fwd_3', 'Mauro Icardi', 'FWD', 88, 88, 20, 45, 75, 92, 89, 78, 84, 94, 88, 32, 18000000, NULL);

-- 2. Young Talents (Rating 70-80, High Potential)
INSERT INTO players (id, name, position, rating, klt, klc, tk, pas, sut, kfa, hiz, guc, alg, top, age, market_value, potential, profile_id) VALUES
('p_y_1', 'Semih Kılıçsoy', 'FWD', 78, 78, 25, 40, 72, 82, 75, 84, 82, 75, 80, 19, 12000000, 92, NULL),
('p_y_2', 'Kenan Yıldız', 'MID', 79, 79, 28, 55, 80, 78, 70, 86, 78, 82, 88, 20, 30000000, 94, NULL),
('p_y_3', 'Ferdi Kadıoğlu', 'DEF', 82, 82, 35, 80, 84, 72, 65, 88, 76, 82, 86, 25, 25000000, 88, NULL);

-- 3. Solid Veterans (Rating 75-84)
INSERT INTO players (id, name, position, rating, klt, klc, tk, pas, sut, kfa, hiz, guc, alg, top, age, market_value, profile_id) VALUES
('p_v_1', 'Edin Dzeko', 'FWD', 83, 83, 20, 35, 78, 86, 92, 65, 88, 90, 84, 39, 3000000, NULL),
('p_v_2', 'Dusan Tadic', 'MID', 85, 85, 25, 40, 92, 84, 70, 72, 75, 95, 92, 36, 5000000, NULL);
