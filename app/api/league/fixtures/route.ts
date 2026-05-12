import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const leagueId = searchParams.get('leagueId'); // This might be tier or league uuid
  
  const supabase = getSupabase();
  if (!supabase) {
    return NextResponse.json({ source: 'offline', fixtures: [] });
  }

  try {
    // 1. Resolve league UUID from tier if it's a number
    let targetLeagueId = leagueId;
    if (leagueId && !isNaN(Number(leagueId))) {
      const { data: leagueData } = await supabase
        .from('leagues')
        .select('id')
        .eq('tier', parseInt(leagueId))
        .single();
      if (leagueData) targetLeagueId = leagueData.id;
    }

    if (!targetLeagueId) {
      return NextResponse.json({ source: 'error', fixtures: [] });
    }

    // 2. Get current season for this league
    const { data: seasonData } = await supabase
      .from('seasons')
      .select('id')
      .eq('league_id', targetLeagueId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!seasonData) {
      return NextResponse.json({ source: 'no_season', fixtures: [] });
    }

    // 3. Get fixtures
    const { data: fixtures, error } = await supabase
      .from('fixtures')
      .select(`
        id,
        tur,
        match_date,
        match_time,
        status,
        home_score,
        away_score,
        home:league_teams!home_team_id (name, id),
        away:league_teams!away_team_id (name, id)
      `)
      .eq('season_id', seasonData.id)
      .order('tur', { ascending: false })
      .order('match_date', { ascending: false })
      .limit(50);

    if (error) throw error;

    return NextResponse.json({
      source: 'supabase',
      fixtures: fixtures || []
    });

  } catch (error: any) {
    console.error('Fixtures API Error:', error);
    return NextResponse.json({ source: 'error', message: error.message, fixtures: [] });
  }
}
