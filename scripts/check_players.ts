import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Environment variables missing!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function check() {
  console.log('Checking Supabase for players...');
  const { data, error } = await supabase.from('players').select('id, name').limit(5);
  
  if (error) {
    console.error('Error fetching players:', error.message);
    return;
  }
  
  if (!data || data.length === 0) {
    console.log('No players found in the "players" table.');
  } else {
    console.log('Found players:');
    data.forEach(p => console.log(`- ${p.name || '(No Name)'} (ID: ${p.id})`));
  }
}

check();
