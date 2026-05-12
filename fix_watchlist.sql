-- CORRECTED SQL: UUID vs TEXT mismatch fix
-- We explicitly cast to handle comparisons between auth.users (UUID) and profiles (TEXT)

-- 1. Create a function to safely check connection
CREATE OR REPLACE FUNCTION public.get_column_info(table_name text)
RETURNS TABLE(column_name text, data_type text) AS $$
BEGIN
    RETURN QUERY 
    SELECT c.column_name::text, c.data_type::text
    FROM information_schema.columns c
    WHERE c.table_name = $1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Watchlist Details View with explicit casting
CREATE OR REPLACE VIEW public.watchlist_details AS
SELECT 
    w.user_id,
    w.player_id,
    p.*
FROM public.watchlist w
JOIN public.players p ON w.player_id = p.id
-- Handle potential UUID in user_id if it's stored as text or uuid
WHERE (w.user_id::text = p.profile_id::text);

-- 3. Ensure RLS for Watchlist allows the user to see their own data
ALTER TABLE public.watchlist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own watchlist" ON public.watchlist;
CREATE POLICY "Users can manage their own watchlist" ON public.watchlist
    FOR ALL 
    USING (auth.uid()::text = user_id::text)
    WITH CHECK (auth.uid()::text = user_id::text);
