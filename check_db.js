const fs = require('fs');
const env = fs.readFileSync('.env', 'utf8').split('\n').reduce((acc, line) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim().replace(/^"|"$/g, '');
  return acc;
}, {});
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
(async () => {
  const { data, error } = await supabase.from('players').select('*').limit(20);
  console.log('Error:', error);
  console.log('Data:', JSON.stringify(data?.map(p => ({ id: p.id, name: p.name, team_name: p.team_name, club: p.club, user_id: p.user_id, profile_id: p.profile_id }))));
  const { data: bjk } = await supabase.from('players').select('*').ilike('team_name', '%siyah%');
  console.log('BJK:', JSON.stringify(bjk?.map(p => ({ id: p.id, name: p.name, team_name: p.team_name, club: p.club, user_id: p.user_id, profile_id: p.profile_id }))));
})();
