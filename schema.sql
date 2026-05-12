-- Profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY,
    manager_name TEXT,
    team_name TEXT,
    level INTEGER DEFAULT 1,
    xp INTEGER DEFAULT 0,
    money BIGINT DEFAULT 50000000,
    fans INTEGER DEFAULT 1000,
    reputation INTEGER DEFAULT 50,
    mg_coins INTEGER DEFAULT 100,
    current_day INTEGER DEFAULT 1,
    ticket_price INTEGER DEFAULT 20,
    academy_level INTEGER DEFAULT 1,
    academy_extra_slots BOOLEAN DEFAULT FALSE,
    stadium_capacity INTEGER DEFAULT 10000,
    region TEXT,
    active_upgrade_type TEXT,
    active_upgrade_id TEXT,
    active_upgrade_finish_day INTEGER,
    stadium_upgrades JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Players table
CREATE TABLE IF NOT EXISTS public.players (
    id TEXT PRIMARY KEY,
    profile_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    position TEXT NOT NULL,
    rating INTEGER DEFAULT 60,
    potential INTEGER DEFAULT 70,
    hidden_potential INTEGER DEFAULT 70,
    age INTEGER DEFAULT 18,
    market_value BIGINT DEFAULT 1000000,
    salary INTEGER DEFAULT 5000,
    nation TEXT,
    club TEXT,
    team_name TEXT,
    preferred_foot TEXT,
    defending INTEGER DEFAULT 50,
    passing INTEGER DEFAULT 50,
    shooting INTEGER DEFAULT 50,
    speed INTEGER DEFAULT 50,
    power INTEGER DEFAULT 50,
    vision INTEGER DEFAULT 50,
    control INTEGER DEFAULT 50,
    klt INTEGER,
    pas INTEGER,
    sut INTEGER,
    tk INTEGER,
    hiz INTEGER,
    guc INTEGER,
    alg INTEGER,
    top INTEGER,
    kfa INTEGER,
    klc INTEGER,
    cond INTEGER DEFAULT 100,
    form INTEGER DEFAULT 60,
    morale INTEGER DEFAULT 60,
    confidence INTEGER DEFAULT 60,
    personality TEXT,
    traits TEXT[],
    neg_traits TEXT[],
    personality_traits TEXT[],
    play_style TEXT,
    special_role TEXT,
    is_legend BOOLEAN DEFAULT FALSE,
    is_for_sale BOOLEAN DEFAULT FALSE,
    sale_price BIGINT,
    scouted BOOLEAN DEFAULT FALSE,
    scouting_stars INTEGER DEFAULT 0,
    scouting_count INTEGER DEFAULT 0,
    injury JSONB,
    trait_levels JSONB,
    style_levels JSONB,
    photo_url TEXT,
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
    goal_stats JSONB DEFAULT '{}'::jsonb,
    save_stats JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Watchlist table
CREATE TABLE IF NOT EXISTS public.watchlist (
    user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
    player_id TEXT REFERENCES public.players(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, player_id)
);

-- Active Tactics table
CREATE TABLE IF NOT EXISTS public.active_tactics (
    id TEXT PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    formation TEXT DEFAULT '4-4-2',
    mentality INTEGER DEFAULT 3,
    pressing BOOLEAN DEFAULT FALSE,
    passing_style TEXT DEFAULT 'Karışık',
    intensity TEXT DEFAULT 'normal',
    line_height INTEGER DEFAULT 50,
    width INTEGER DEFAULT 50,
    aggression INTEGER DEFAULT 50,
    passing_intensity INTEGER DEFAULT 50,
    screen_keeper BOOLEAN DEFAULT FALSE,
    waste_time BOOLEAN DEFAULT FALSE,
    park_the_bus BOOLEAN DEFAULT FALSE,
    cross_game BOOLEAN DEFAULT FALSE,
    lone_striker_counter BOOLEAN DEFAULT FALSE,
    play_style TEXT DEFAULT 'dengeli',
    tempo TEXT DEFAULT 'normal',
    defensive_line TEXT DEFAULT 'normal',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Messages table
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
    sender_name TEXT NOT NULL,
    receiver_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE, -- null for global chat
    content TEXT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    is_read BOOLEAN DEFAULT FALSE,
    type TEXT DEFAULT 'chat', -- 'dm', 'chat', 'offer'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Realtime for messages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END $$;

-- Training State table
CREATE TABLE IF NOT EXISTS public.training_state (
    id TEXT PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    coach_quality FLOAT DEFAULT 1.0,
    assignments JSONB DEFAULT '[]'::jsonb,
    last_session_results JSONB DEFAULT '{}'::jsonb,
    scouting JSONB DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
