
import { getSupabase } from './lib/supabase';
import { generatePlayer } from './lib/fm/playerGenerator';
import { Player } from './lib/fm/types';

async function resetAllPlayers() {
  const supabase = getSupabase();
  if (!supabase) {
    console.error("Supabase connection failed.");
    return;
  }

  console.log("Cleaning up current players...");
  const { error: deleteError } = await supabase.from('players').delete().neq('id', 'placeholder');
  if (deleteError) {
    console.error("Error deleting players:", deleteError.message);
    return;
  }

  console.log("Fetching all teams...");
  const { data: teams, error: teamsError } = await supabase.from('league_teams').select('*');
  if (teamsError || !teams) {
    console.error("Error fetching teams:", teamsError?.message);
    return;
  }

  console.log(`Generating players for ${teams.length} teams...`);

  for (const team of teams) {
    console.log(`Generating squad for ${team.name} (Strength: ${team.strength || team.rating})...`);
    const squad: Partial<Player>[] = [];
    const rating = team.strength || team.rating || 70;

    const playersToInsert = [];
    for(let i=0; i<18; i++) {
        const pos = i < 2 ? 'GK' : (i < 8 ? 'DEF' : (i < 14 ? 'MID' : 'FWD'));
        const p = generatePlayer(pos, rating);
        playersToInsert.push({
            id: p.id,
            profile_id: '00000000-0000-0000-0000-000000000000', // System user UUID
            name: p.name,
            position: p.position,
            rating: p.rating,
            potential: p.potential,
            age: p.age,
            speed: p.speed,
            power: p.power,
            passing: p.passing,
            shooting: p.shooting,
            defending: p.defending,
            vision: p.vision || p.rating,
            control: p.control || p.rating,
            cond: p.cond,
            play_style: p.playStyle,
            market_value: Math.round(p.market_value),
            team_name: team.name,
            personality: JSON.stringify({
                traits: p.traits,
                negTraits: p.negTraits,
                personalityTraits: p.personalityTraits,
                traitLevels: p.traitLevels
            }),
            klt: p.potential, // mapping some stats to klt/klc etc for redundancy if needed
            hiz: p.speed,
            guc: p.power,
            pas: p.passing,
            sut: p.shooting,
            alg: p.vision || p.rating,
            top: p.control || p.rating,
        });
    }

    const { error: insertError } = await supabase.from('players').insert(playersToInsert);
    if (insertError) {
      console.error(`Error inserting players for ${team.name}:`, insertError.message);
    }
  }

  console.log("All players reset and regenerated successfully.");
}

resetAllPlayers();
