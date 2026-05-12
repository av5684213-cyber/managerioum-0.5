
import { getSupabase } from './lib/supabase';

async function seedStandings() {
  const supabase = getSupabase();
  if (!supabase) return;

  const { data: teams } = await supabase.from('teams').select('id, league_id');
  if (!teams) return;

  for (const team of teams) {
    // We already checked count, but let's just try to insert/upsert
    // If it violates RLS, we'll know
    const { error } = await supabase.from('league_standings').upsert({
      team_id: team.id,
      points: 0, played: 0, won: 0, drawn: 0, lost: 0
    }, { onConflict: 'team_id' });
    
    if (error) console.error(`Error for team ${team.id}:`, error.message);
  }
  console.log("Standings seeded.");
}

seedStandings();
