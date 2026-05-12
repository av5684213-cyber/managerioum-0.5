import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseAnonKey!);

async function checkProfile() {
  const userId = 'Siyahbeyazfc_001';
  console.log(`Checking profile for ${userId}...`);
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  
  if (error) {
    console.log('Profile not found:', error.message);
  } else {
    console.log('Profile found:');
    console.log(data);
  }
}

checkProfile();
