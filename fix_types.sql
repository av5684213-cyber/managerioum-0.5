-- FIX: UUID vs TEXT mismatch
-- This block handles the conversion of text columns to UUID where appropriate
DO $do$
BEGIN
    -- Check if watchlist table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'watchlist') THEN
        -- Check if user_id is text
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'watchlist' AND column_name = 'user_id' AND data_type = 'text') THEN
            -- Only convert if all values are indeed UUIDs
            IF (SELECT count(*) FROM public.watchlist WHERE user_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') = 0 THEN
                ALTER TABLE public.watchlist DROP CONSTRAINT IF EXISTS watchlist_user_id_fkey;
                ALTER TABLE public.watchlist ALTER COLUMN user_id TYPE UUID USING user_id::UUID;
                -- Try to re-add fkey if auth.users exists
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
                    ALTER TABLE public.watchlist ADD CONSTRAINT watchlist_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
                END IF;
            END IF;
        END IF;
    END IF;
END
$do$;

-- Create the view again with explicit casting to avoid 'operator does not exist' error
CREATE OR REPLACE VIEW public.watchlist_details AS
SELECT 
    w.user_id,
    w.player_id,
    p.*
FROM public.watchlist w
JOIN public.players p ON w.player_id = p.id
WHERE w.user_id::text = p.profile_id::text OR w.user_id::text = (SELECT id::text FROM public.profiles WHERE id::text = w.user_id::text LIMIT 1);
