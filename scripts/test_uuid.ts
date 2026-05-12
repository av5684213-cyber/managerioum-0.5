import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseAnonKey!);

async function testInsert() {
  const id = 'Siyahbeyazfc_001';
  console.log(`Attempting to insert profile with id: ${id}...`);
  const { error } = await supabase.from('profiles').insert({ id, team_name: 'Test' });
  if (error) {
    console.error('Insert Error:', error.message);
    console.error('Error Code:', error.code);
  } else {
    console.log('Insert successful!');
  }
}

testInsert();
