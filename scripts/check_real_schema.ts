import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseAnonKey!);

async function checkSchema() {
  const { data, error } = await supabase.rpc('get_column_info', { table_name: 'profiles' });
  // If RPC doesn't exist, try another way
  if (error) {
    console.log('RPC check failed, trying information_schema...');
    // This might fail if RLS prevents access to information_schema
    const { data: cols, error: err2 } = await supabase.from('profiles').select().limit(1);
    if (!err2 && cols && cols.length > 0) {
       console.log('Sample data keys:', Object.keys(cols[0]));
       // We can't easily get types from here without a specific query
    }
  } else {
    console.log(data);
  }
}

checkSchema();
