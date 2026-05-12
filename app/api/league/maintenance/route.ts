import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';

export async function GET() {
  const supabase = getSupabase();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 });
  }

  try {
    console.log('League maintenance triggered');
    
    // 0. Ensure leagues exist
    const defaultLeagues = [
      { id: '11111111-1111-1111-1111-111111111111', name: '1. Lig', tier: 1 },
      { id: '22222222-2222-2222-2222-222222222222', name: '2. Lig', tier: 2 },
      { id: '33333333-3333-3333-3333-333333333333', name: '3. Lig', tier: 3 },
      { id: '44444444-4444-4444-4444-444444444444', name: '4. Lig', tier: 4 },
    ];

    for (const dl of defaultLeagues) {
      await supabase.from('leagues').upsert(dl, { onConflict: 'id' });
    }

    // 1. Get all leagues
    const { data: leagues, error: leagueError } = await supabase.from('leagues').select('*');
    if (leagueError) throw leagueError;

    const maintenanceResults = [];

    const allTierTeamNames: Record<number, string[]> = {
      1: ['Kartal Gücü', 'Aslan United', 'Kanarya City', 'Fırtına FC', 'Boğaz Spor', 'Yıldızlar Birliği', 'Anadolu Kartalı', 'Sahil Belediye', 'İç Anadolu FC', 'Akdeniz Spor', 'Ege United', 'Marmara Gücü', 'Zirve Spor', 'Güneşli City', 'Mavi Liman', 'Altınordu Yıldız', 'Demir Spor', 'Kuzey Gücü'],
      2: ['Körfez City', 'Yeşil Vadi', 'Çınar Spor', 'Gümüş Ok', 'Yıldırım United', 'Fırtına 1923', 'Başkent Akademi', 'Ovada City', 'Dağ United', 'Liman Spor', 'Sanayi Gücü', 'Demir Bilek', 'Altın Patiler', 'Gölge Spor', 'Işık City', 'Gece United', 'Toprak FC', 'Rüzgar Spor'],
      3: ['Buzul United', 'Lav Spor', 'Kutup City', 'Kumral FC', 'Çöl United', 'Vaha Spor', 'Derin Su City', 'Zeytin Spor', 'Üzüm United', 'Pamuk FC', 'İpek City', 'Keten Spor', 'Dantel United', 'Nakış Spor', 'Boya City', 'Fırça FC', 'Tuval United', 'Sergi Spor'],
      4: ['Yaz United', 'Kış Spor', 'Bahar City', 'Güz FC', 'Mevsim United', 'Zaman Spor', 'Saat City', 'Dakika FC', 'Saniye United', 'An Spor', 'Rüya City', 'Gerçek FC', 'Hayal United', 'Umut Spor', 'Barış City', 'Sevgi FC', 'Dost United', 'Kardeş Spor']
    };

    for (const league of (leagues || [])) {
      // 1. Check current season progress
      const { data: currentSeason } = await supabase
        .from('seasons')
        .select('*')
        .eq('league_id', league.id)
        .eq('is_finished', false)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (currentSeason) {
        // Check if all rounds are finished (34 fixtures expected for 18 teams)
        const { count: pendingFixtures } = await supabase
          .from('fixtures')
          .select('*', { count: 'exact', head: true })
          .eq('season_id', currentSeason.id)
          .eq('status', 'scheduled');

        // If today is Sunday and no more fixtures, or if it's the weekend after 34 rounds
        const todayDay = new Date().getDay(); // 0 is Sunday
        if (pendingFixtures === 0 && todayDay === 0) {
          console.log(`Season ${currentSeason.id} finished for ${league.name}. Finalizing...`);
          await supabase.rpc('finalize_season', { p_season_id: currentSeason.id });
          maintenanceResults.push({ league: league.name, status: 'Finalized' });
          // If we finalized, we might want to start the check again to create new season
        }
      }

      // Ensure teams exist for this league
      const { count } = await supabase.from('league_teams').select('*', { count: 'exact', head: true }).eq('league_id', league.id);
      if (count === 0) {
        const names = allTierTeamNames[league.tier as 1|2|3|4] || [];
        const teamsToInsert = names.map((name, idx) => ({
          league_id: league.id,
          name,
          strength: 85 - (league.tier - 1) * 10 - idx,
          is_npc: true
        }));
        await supabase.from('league_teams').insert(teamsToInsert);
      }

      // 2. Check if active season exists for this year (e.g. 2025/26)
      const year = '2025/26';
      const { data: existingSeason, error: seasonCheckError } = await supabase
        .from('seasons')
        .select('id, is_finished')
        .eq('league_id', league.id)
        .eq('year', year)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      let seasonId = existingSeason?.id;

      if (!existingSeason || existingSeason.is_finished) {
        console.log(`Creating new season for league ${league.name}`);
        // 3. Create new season (Starting on Monday)
        const sNow = new Date();
        const sDay = sNow.getDay();
        const sDiff = sNow.getDate() - sDay + (sDay === 0 ? -6 : 1);
        const sMonday = new Date(sNow.setDate(sDiff));

        const { data: newSeason, error: createSeasonError } = await supabase
          .from('seasons')
          .insert({
            league_id: league.id,
            year: year,
            start_date: sMonday.toISOString().split('T')[0],
            current_tur: 1,
            is_finished: false
          })
          .select()
          .single();

        if (createSeasonError) {
          console.error(`Error creating season for league ${league.name}:`, createSeasonError);
          continue;
        }
        seasonId = newSeason.id;

        // 4. Generate fixtures for the new season
        const { error: fixtureError } = await supabase.rpc('generate_league_fixtures', { p_season_id: seasonId });
        if (fixtureError) {
          console.error(`Error generating fixtures for league ${league.name}:`, fixtureError);
        } else {
          console.log(`Fixtures generated for ${league.name}`);
        }
      }

      maintenanceResults.push({
        league: league.name,
        seasonId,
        status: existingSeason ? 'Existing' : 'Created'
      });
    }

    // 5. Update user team names in league_teams if profile changed
    const { data: profiles } = await supabase.from('profiles').select('id, team_name');
    for (const prof of (profiles || [])) {
      if (prof.team_name) {
        await supabase.from('league_teams')
          .update({ name: prof.team_name })
          .eq('profile_id', prof.id);
      }
    }
    
    return NextResponse.json({ 
      success: true, 
      message: 'Maintenance completed successfully',
      results: maintenanceResults
    });
  } catch (error: any) {
    console.error('Maintenance error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
