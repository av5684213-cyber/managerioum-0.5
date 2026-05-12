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

async function inspect() {
  console.log('Inspecting first 5 players in Supabase...');
  const { data, error } = await supabase.from('players').select('id, name, team_name, profile_id').limit(5);
  
  if (error) {
    console.error('Error fetching players:', error.message);
    return;
  }
  
  console.log('Player data samples:');
  console.table(data);
  
  const { data: profiles } = await supabase.from('profiles').select('id, team_name').limit(5);
  console.log('Profile data samples:');
  console.table(profiles);
}

inspect();
