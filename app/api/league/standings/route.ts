import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';

// Mock data generator for fallback
const getMockStandings = (tier: number) => {
  const allLeagueTeams: Record<number, string[]> = {
    1: ['Kartal Gücü', 'Aslan United', 'Kanarya City', 'Fırtına FC', 'Boğaz Spor', 'Yıldızlar Birliği', 'Anadolu Kartalı', 'Sahil Belediye', 'İç Anadolu FC', 'Akdeniz Spor', 'Ege United', 'Marmara Gücü', 'Zirve Spor', 'Güneşli City', 'Mavi Liman', 'Altınordu Yıldız', 'Demir Spor', 'Kuzey Gücü'],
    2: ['Körfez City', 'Yeşil Vadi', 'Dağ Gücü', 'Ovalar Spor', 'Nehir United', 'Kale City', 'Bozkır FC', 'Rüzgar Spor', 'Toprak United', 'Bulut City', 'Yalnız Kurtlar', 'Sarp Kayalar', 'Kara Elmas', 'Gümüş Ay', 'Tunç Bilek', 'Çelik Kanat', 'Şimşek Spor', 'Poyraz FC'],
    3: ['Buzul United', 'Lav Spor', 'Kumsal City', 'Orman Birliği', 'Gök Kuşağı', 'Kutup FC', 'Ekvator United', 'Tropikal Spor', 'Çöl Fırtınası', 'Vaha City', 'Mağara FC', 'Zümrüt United', 'Safir Spor', 'Yakut City', 'Kehribar FC', 'Mercan United', 'İnci City', 'Sedef Spor'],
    4: ['Yaz United', 'Kış Spor', 'Bahar City', 'Güz Birliği', 'Ay Tutulması', 'Güneş Tutulması', 'Samanyolu FC', 'Andromeda United', 'Kozmos Spor', 'Bulutsu City', 'Kara Delik FC', 'Yıldız Tozu', 'Pulsar United', 'Kuasar Spor', 'Omega FC', 'Alfa Birliği', 'Beta United', 'Gama City']
  };

  const teamsForTier = allLeagueTeams[tier] || allLeagueTeams[1];
  const teams = teamsForTier.map((name, index) => ({
    name,
    is_npc: index !== 0 // First team is user if possible
  }));

  return teams.map((team, i) => ({
    id: `mock-${tier}-${i}`,
    team_id: `team-${tier}-${i}`,
    played: 1,
    won: i === 0 ? 1 : 0,
    drawn: 0,
    lost: i === 0 ? 0 : 1,
    goals_for: i === 0 ? 3 : 0,
    goals_against: i === 0 ? 0 : 3,
    goal_diff: i === 0 ? 3 : -3,
    points: i === 0 ? 3 : 0,
    form: i === 0 ? 'W' : 'L',
    teams: {
      name: team.name,
      is_user_team: !team.is_npc,
      avg_rating: 75 - i
    }
  }));
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const leagueId = searchParams.get('leagueId'); // This might be an ID or a tier number in fallback
  const leagueTier = parseInt(leagueId || '1');

  const supabase = getSupabase();
  if (!supabase) {
    return NextResponse.json({ 
      source: 'offline', 
      leagues: [
        { id: 1, name: '1. Lig', tier: 1 },
        { id: 2, name: '2. Lig', tier: 2 },
        { id: 3, name: '3. Lig', tier: 3 },
        { id: 4, name: '4. Lig 1. Grup', tier: 4 },
        { id: 5, name: '4. Lig 2. Grup', tier: 4 },
        { id: 6, name: '4. Lig 3. Grup', tier: 4 },
      ], 
      standings: getMockStandings(leagueTier) 
    });
  }

  try {
    let finalLeagueId = leagueId;

    // Check if leagueId is actually a UUID
    const isUuid = leagueId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(leagueId);

    if (!isUuid) {
      // It's likely a tier number, find the first league in that tier
      const { data: tierLeagues, error: tierError } = await supabase
        .from('leagues')
        .select('id')
        .eq('tier', leagueTier)
        .order('name', { ascending: true });
      
      if (!tierError && tierLeagues && tierLeagues.length > 0) {
        finalLeagueId = tierLeagues[0].id;
      } else if (!leagueId || leagueId === 'undefined') {
        // Fallback to Tier 1
        const { data: firstLeague } = await supabase.from('leagues').select('id').eq('tier', 1).single();
        finalLeagueId = firstLeague?.id;
      }
    }

    if (!finalLeagueId) {
      return NextResponse.json({ 
        source: 'fallback_no_league', 
        leagues: await getAllLeagues(supabase),
        standings: getMockStandings(leagueTier) 
      });
    }

    return await getStandingsForLeague(supabase, finalLeagueId);

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json({ 
      source: 'error_fallback',
      standings: getMockStandings(leagueTier) 
    });
  }
}

async function getStandingsForLeague(supabase: any, leagueId: string) {
  const { data: seasonData, error: seasonError } = await supabase
    .from('seasons')
    .select('id')
    .eq('league_id', leagueId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (seasonError || !seasonData) {
    return NextResponse.json({ 
      source: 'fallback_no_season', 
      leagues: [
        { id: 1, name: '1. Lig', tier: 1 },
        { id: 2, name: '2. Lig', tier: 2 },
        { id: 3, name: '3. Lig', tier: 3 },
        { id: 4, name: '4. Lig', tier: 4 },
      ], 
      standings: getMockStandings(1) 
    });
  }

  const { data: standings, error: standingsError } = await supabase
    .from('league_standings')
    .select(`
      id,
      team_id,
      played,
      won,
      drawn,
      lost,
      gf,
      ga,
      gd,
      points,
      form,
      league_teams!inner (
        name,
        is_npc
      )
    `)
    .eq('season_id', seasonData.id)
    .order('points', { ascending: false })
    .order('gd', { ascending: false });

  if (standingsError) {
    return NextResponse.json({ 
      source: 'error',
      standings: getMockStandings(1)
    });
  }

  const formattedStandings = standings.map((s: any) => ({
    id: s.id,
    team_id: s.team_id,
    played: s.played,
    won: s.won,
    drawn: s.drawn,
    lost: s.lost,
    goals_for: s.gf,
    goals_against: s.ga,
    gd: s.gd ?? (s.gf - s.ga) ?? 0,
    points: s.points ?? (s.won * 3 + s.drawn) ?? 0,
    form: s.form,
    teams: {
      name: s.league_teams?.name || 'Bilinmiyor',
      is_user_team: !s.league_teams?.is_npc,
      avg_rating: 70
    }
  }));

  // Sort by points, then gd, then gf
  const sorted = formattedStandings.sort((a: any, b: any) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    return b.gf - a.gf;
  });

  return NextResponse.json({
    source: 'supabase',
    leagues: await getAllLeagues(supabase),
    standings: sorted
  });
}

async function getAllLeagues(supabase: any) {
  const { data } = await supabase.from('leagues').select('*').order('tier', { ascending: true });
  return data || [];
}
