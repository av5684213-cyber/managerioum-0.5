
import { getSupabase } from './lib/supabase';

async function test() {
  const supabase = getSupabase();
  if (!supabase) return;

  const { data: teams } = await supabase.from('league_teams').select('id').limit(2);
  if (!teams || teams.length < 2) {
    console.log("No teams found in league_teams!");
    return;
  }

  const row = {
    league_id: 1, // Number
    matchday: 1,
    home_team_id: teams[0].id,
    away_team_id: teams[1].id,
    played_at: new Date().toISOString(),
    match_date: new Date().toISOString().split('T')[0], // Add match_date just in case
    match_time: "12:00", // Add match_time just in case
    season_id: '00000000-0000-0000-0000-000000000000' // dummy uuid just in case it is required
  };

  console.log("Inserting row:", row);
  const { data, error } = await supabase.from('fixtures').insert(row).select();
  if (error) {
    console.error("Insert Error:", error.message, error.details, error.hint);
  } else {
    console.log("Insert Success! Data:", data);
  }
}

test();
