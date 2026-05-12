
import { getSupabase } from './lib/supabase';
import { randomUUID } from 'crypto';

async function seed() {
  const supabase = getSupabase();
  if (!supabase) return;

  const leagueTeams: Record<number, { name: string; rating: number }[]> = {
    1: [
      { name: 'Siyahbeyazfc', rating: 76 },
      { name: 'Galatasaray', rating: 78 },
      { name: 'Fenerbahçe', rating: 77 },
      { name: 'Beşiktaş', rating: 76 },
      { name: 'Trabzonspor', rating: 75 },
      { name: 'Başakşehir', rating: 73 },
      { name: 'Adana Demir', rating: 73 },
      { name: 'Konyaspor', rating: 72 },
      { name: 'Sivasspor', rating: 72 },
      { name: 'Antalyaspor', rating: 71 },
      { name: 'Kayserispor', rating: 71 },
      { name: 'Hatayspor', rating: 70 },
      { name: 'Gaziantep FK', rating: 70 },
      { name: 'Alanyaspor', rating: 69 },
      { name: 'Rizespor', rating: 69 },
      { name: 'Kasımpaşa', rating: 68 },
      { name: 'Ankaragücü', rating: 68 },
      { name: 'Pendikspor', rating: 67 },
    ],
    2: [
      { name: 'Bursaspor', rating: 67 }, { name: 'İsteyur', rating: 66 }, { name: 'Diyarbakır', rating: 66 }, { name: 'Bosphorus', rating: 65 }, { name: 'Sakarya', rating: 65 }, { name: 'Manisa', rating: 64 }, { name: 'İzmirSK', rating: 64 }, { name: 'Eskişehir', rating: 63 }, { name: 'Boluspor', rating: 63 }, { name: 'Ümraniye', rating: 62 }, { name: 'Bandırma', rating: 62 }, { name: 'Giresun', rating: 62 }, { name: 'Tuzlaspor', rating: 61 }, { name: 'Erzurum', rating: 61 }, { name: 'Altay', rating: 61 }, { name: 'Balıkesir', rating: 60 }, { name: 'Amedspor', rating: 60 }, { name: 'Kocaelispor', rating: 60 },
    ],
    3: [
        { name: 'Ankara Demir', rating: 59 }, { name: 'Bursa Yıldırım', rating: 58 }, { name: 'Karşıyaka', rating: 58 }, { name: 'Zonguldak', rating: 57 }, { name: 'Malatya FK', rating: 57 }, { name: 'Adıyaman', rating: 56 }, { name: 'Şanlıurfa', rating: 56 }, { name: 'Kütahya', rating: 55 }, { name: 'Elazığspor', rating: 55 }, { name: 'Batman Petrol', rating: 54 }, { name: 'Osmanlıspor', rating: 54 }, { name: 'İstanbulspor', rating: 53 }, { name: 'Yeni Malatya', rating: 53 }, { name: 'Aydınspor', rating: 52 }, { name: 'Tokatspor', rating: 52 }, { name: 'Kastamonu', rating: 52 }, { name: 'Çorum FK', rating: 51 }, { name: 'Nazillispor', rating: 51 },
    ],
    4: [
        { name: 'Silivrispor', rating: 50 }, { name: 'Etimesgut', rating: 49 }, { name: 'Kırşehir FK', rating: 49 }, { name: 'Kırıkkale', rating: 48 }, { name: 'Artvin Hopa', rating: 48 }, { name: 'Bayburt', rating: 47 }, { name: 'Muğlaspor', rating: 47 }, { name: 'Fatsa Bld', rating: 46 }, { name: 'Düzcespor', rating: 46 }, { name: 'Serik Bld', rating: 45 }, { name: 'Pazarspor', rating: 45 }, { name: 'Hekimoğlu', rating: 44 }, { name: 'Tarsus İY', rating: 44 }, { name: 'Erzincan', rating: 43 }, { name: 'İskenderun', rating: 43 }, { name: 'Bucaspor', rating: 42 }, { name: 'Menemen FK', rating: 42 }, { name: 'Afyonspor', rating: 42 },
    ]
  };

  console.log(`Checking if teams exist...`);
  const { count, error: countError } = await supabase.from('league_teams').select('*', { count: 'exact', head: true });
  
  if (count === 0 || countError) {
      console.log(`Seeding all teams...`);
      const allTeams = Object.values(leagueTeams).flat();
      const inserts = allTeams.map(t => ({
          name: t.name,
          strength: t.rating,
          is_npc: true,
          profile_id: null
      }));
      const { error } = await supabase.from('league_teams').insert(inserts);
      if (error) console.error(`Error seeding teams:`, error.message);
  }

  console.log("Seeding complete.");
}

seed();
