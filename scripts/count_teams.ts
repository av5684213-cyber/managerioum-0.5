import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseAnonKey!);

async function countTeams() {
  console.log('Counting players for team "Siyahbeyazfc"...');
  const { count, error } = await supabase.from('players').select('*', { count: 'exact', head: true }).eq('team_name', 'Siyahbeyazfc');
  if (error) {
    console.error(error);
    return;
  }
  console.log(`Players in "Siyahbeyazfc": ${count}`);

  const { data: players } = await supabase.from('players').select('name, team_name').limit(10);
  console.log('Sample players:');
  console.table(players);
}

countTeams();
