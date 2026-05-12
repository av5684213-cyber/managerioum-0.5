import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import { generatePlayer } from '@/lib/fm/playerGenerator';
import { MOCK_PLAYERS_POOL } from '@/lib/fm/data';
import { generateLocalizedPlayer } from '@/lib/fm/region-generator';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const teamName = searchParams.get('teamName');

  if (!teamName) {
    return NextResponse.json({ error: 'Team name is required' }, { status: 400 });
  }

  const supabase = getSupabase();
  
  // Helper to generate dynamic squad for offline/missing teams
  const generateMockSquad = (name: string) => {
    // Simple seeded random generator
    const createSeededRandom = (seed: string) => {
      let h = 0;
      for (let i = 0; i < seed.length; i++) {
        h = Math.imul(31, h) + seed.charCodeAt(i) | 0;
      }
      return () => {
        h = Math.imul(48271, h) | 0;
        return (h >>> 0) / 2147483647;
      };
    };

    const teamRandom = createSeededRandom(name);

    // If it's Beşiktaş or Siyahbeyazfc and we are offline, we can use the pool
    if (name.toLowerCase().includes('beşiktaş') || name.toLowerCase().includes('siyahbeyazfc')) {
      return MOCK_PLAYERS_POOL.map(p => ({ ...p, club: name }));
    }

    const squad = [];
    // Generate 18 players for other teams
    for (let i = 0; i < 18; i++) {
      const pos = i === 0 ? 'GK' : i < 7 ? 'DEF' : i < 13 ? 'MID' : 'FWD';
      
      // Use index and team name for player seed
      const playerSeed = `${name}-p-${i}`;
      const playerRandom = createSeededRandom(playerSeed);
      
      const p = generatePlayer(pos, undefined, playerRandom);
      squad.push({
        ...p,
        id: `mock-${name}-${i}`,
        club: name,
        market_value: Math.floor(p.market_value * (0.4 + playerRandom())),
        rating: Math.max(60, Math.min(85, p.rating + Math.floor(playerRandom() * 8) - 4))
      });
    }
    return squad;
  };

  if (!supabase) {
    return NextResponse.json({ 
      source: 'offline_generated',
      players: generateMockSquad(teamName) 
    });
  }

  try {
    const { data: players, error } = await supabase
      .from('players')
      .select('*')
      .eq('team_name', teamName);

    if (error || !players || players.length === 0) {
      // PERSISTENCE: Generate and attempt to SAVE if none found
      const playersInBatch = [];
      for (let i = 0; i < 18; i++) {
         const pos = i === 0 ? 'GK' : i < 6 ? 'DEF' : i < 12 ? 'MID' : 'FWD';
         const p = generateLocalizedPlayer('tr', teamName, 1);
         
         const dbPlayer = {
            id: `seed-${teamName}-${i}`, // Stable ID
            name: p.name,
            position: pos,
            rating: p.rating,
            speed: p.speed ?? 50,
            power: p.power ?? 50,
            passing: p.passing ?? 50,
            shooting: p.shooting ?? 50,
            defending: p.defending ?? 50,
            control: p.control ?? 50,
            vision: p.vision ?? 50,
            klt: p.rating,
            pas: p.passing ?? 50,
            sut: p.shooting ?? 50,
            tk: p.defending ?? 50,
            hiz: p.speed ?? 50,
            guc: p.power ?? 50,
            alg: p.vision ?? 50,
            top: p.control ?? 50,
            kfa: p.heading || 50,
            klc: p.goalkeeping || (pos === 'GK' ? p.rating : 10),
            team_name: teamName,
            age: p.age,
            potential: p.potential,
            personality: JSON.stringify({
              traits: p.traits || [],
              negTraits: p.negTraits || [],
              personalityTraits: p.personalityTraits || [],
              traitLevels: p.traitLevels || {},
              playStyle: p.playStyle
            })
         };
         playersInBatch.push(dbPlayer);
      }
      
      let initialSquad = playersInBatch;
      try {
        const { data: inserted, error: insertError } = await supabase.from('players').insert(playersInBatch).select();
        if (inserted && !insertError) {
          initialSquad = inserted;
        }
      } catch (e) {
        console.error('Batch seed error:', e);
      }

      return NextResponse.json({ 
        source: 'auto_generated_fixed',
        players: initialSquad.map((p: any) => ({
          ...p,
          rating: p.rating ?? p.klt ?? 60,
          potential: p.potential ?? p.rating ?? 70,
          passing: p.passing ?? p.pas ?? 50,
          shooting: p.shooting ?? p.sut ?? 50,
          defending: p.defending ?? p.tk ?? 50,
          speed: p.speed ?? p.hiz ?? 50,
          power: p.power ?? p.guc ?? 50,
          vision: p.vision ?? p.alg ?? 50,
          control: p.control ?? p.top ?? 50,
          heading: p.heading ?? p.kfa ?? 50,
          goalkeeping: p.goalkeeping ?? p.klc ?? 10,
          cond: p.cond ?? 100,
          form: p.form ?? 70,
          morale: p.morale ?? 70
        }))
      });
    }

    const mappedPlayers = players.map(p => ({
      ...p,
      rating: p.rating ?? p.klt ?? 60,
      potential: p.potential ?? p.rating ?? 70,
      passing: p.passing ?? p.pas ?? 50,
      shooting: p.shooting ?? p.sut ?? 50,
      defending: p.defending ?? p.tk ?? 50,
      speed: p.speed ?? p.hiz ?? 50,
      power: p.power ?? p.guc ?? 50,
      vision: p.vision ?? p.alg ?? 50,
      control: p.control ?? p.top ?? 50,
      heading: p.heading ?? p.kfa ?? 50,
      goalkeeping: p.goalkeeping ?? p.klc ?? 10,
      cond: p.cond ?? (p as any).fitness ?? 100,
      form: p.form ?? 70,
      morale: p.morale ?? 70
    }));

    return NextResponse.json({ players: mappedPlayers });
  } catch (error: any) {
    return NextResponse.json({ 
      source: 'exception_generated',
      players: generateMockSquad(teamName) 
    });
  }
}
