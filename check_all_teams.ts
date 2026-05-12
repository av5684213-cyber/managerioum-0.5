
import { getSupabase } from './lib/supabase';

async function checkTeams() {
  const supabase = getSupabase();
  if (!supabase) return;

  const { data: teams, error } = await supabase.from('teams').select('*').limit(1);
  if (error) {
    console.log("TABLE 'teams' DOES NOT EXIST (or error):", error.message);
  } else {
    console.log("TABLE 'teams' EXISTS. Columns:", Object.keys(teams[0] || {}));
  }

  const { data: leagueTeams, error: err2 } = await supabase.from('league_teams').select('*').limit(1);
  if (err2) {
    console.log("TABLE 'league_teams' DOES NOT EXIST (or error):", err2.message);
  } else {
    console.log("TABLE 'league_teams' EXISTS. Columns:", Object.keys(leagueTeams[0] || {}));
  }
}

checkTeams();
