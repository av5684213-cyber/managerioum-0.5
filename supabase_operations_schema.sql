-- Derin Futbol ve Operasyon Sistemi Şeması (V3 - TEXT Sync)

-- 1. Oyuncu Nüfuz ve İtibar Tablosu
CREATE TABLE IF NOT EXISTS manager_influence (
  id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  level INTEGER DEFAULT 1,
  xp INTEGER DEFAULT 0,
  reputation INTEGER DEFAULT 100,
  unlocked_tiers TEXT[] DEFAULT '{Bronze}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Operasyon Kartları Envanteri (V4 - Rich Data)
CREATE TABLE IF NOT EXISTS manager_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id TEXT REFERENCES profiles(id) ON DELETE CASCADE,
  operation_id TEXT NOT NULL,
  count INTEGER DEFAULT 1,
  is_new BOOLEAN DEFAULT true,
  acquired_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(manager_id, operation_id)
);

-- 3. Maç Öncesi Hazırlık (Planlama Kutucuğu)
CREATE TABLE IF NOT EXISTS match_preparations (
  manager_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  active_slots JSONB DEFAULT '[]', -- [ "media_whisper", "referee_pressure", null ]
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Politikaları
ALTER TABLE manager_influence ENABLE ROW LEVEL SECURITY;
ALTER TABLE manager_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_preparations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Managers can see their own influence" ON manager_influence FOR SELECT USING (auth.uid()::text = id);
CREATE POLICY "Managers can see their own inventory" ON manager_inventory FOR SELECT USING (auth.uid()::text = manager_id);
CREATE POLICY "Managers can manage their match preps" ON match_preparations FOR ALL USING (auth.uid()::text = manager_id);
