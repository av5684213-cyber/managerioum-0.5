
import { getSupabase } from './lib/supabase';
import { generateSeasonFixtures } from './lib/fm/league';

async function seedFixtures() {
  const supabase = getSupabase();
  if (!supabase) return;

  // Clear existing fixtures to be sure (or just check count)
  const { count } = await supabase.from('fixtures').select('*', { count: 'exact', head: true });
  if (count && count > 0) {
    console.log("Fixtures already exist.");
    return;
  }

  const tiers = [1, 2, 3, 4];
  const startDate = "2026-05-04";

  for (const tier of tiers) {
    console.log(`Generating fixtures for Tier ${tier}...`);
    const { data: teams } = await supabase.from('teams').select('*').eq('league_id', tier);
    if (teams && teams.length === 18) {
      console.log(`First team in Tier ${tier}: ${teams[0].id} (${teams[0].name})`);
      const leagueObj = {
        id: tier.toString(),
        name: `League ${tier}`,
        tier: tier as any,
        teams: teams.map(t => ({ id: t.id, name: t.name, color: '#ffffff', avg_rating: t.avg_rating || 70, leagueId: tier.toString() }))
      };
      
      const fixtures = generateSeasonFixtures(leagueObj, "user-team-id", "season-1", startDate);
      const inserts = fixtures.map(f => ({
        league_id: tier,
        tur: f.tur,
        home_team_id: f.homeTeamId,
        away_team_id: f.awayTeamId,
        match_date: f.date,
        match_time: f.time,
        played_at: `${f.date}T${f.time}:00Z`,
        played: false,
        home_score: 0,
        away_score: 0
      }));
      
      const { error } = await supabase.from('fixtures').insert(inserts);
      if (error) console.error(`Error tier ${tier}:`, error.message);
    }
  }
  console.log("Fixtures seeded.");
}

seedFixtures();
