import { getSupabase, isSupabaseConfigured } from '../supabase';

export interface MarketListing {
  id: string;
  player_id: string;
  player_data: any;
  seller_id: string;
  seller_name: string;
  price: number;
  current_bid?: number;
  highest_bidder_id?: string;
  highest_bidder_name?: string;
  min_price?: number;
  max_price?: number;
  is_active: boolean;
  created_at: string;
}

const TAX_RATE = 0.025; // 2.5% Tax

export const listPlayerOnMarket = async (player: any, sellerId: string, sellerName: string, price: number, minPrice?: number, maxPrice?: number) => {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase not configured' };
  const supabase = getSupabase();

  const { error } = await supabase.from('transfer_market').insert({
    player_id: player.id,
    player_data: player,
    seller_id: sellerId,
    seller_name: sellerName,
    price: price,
    min_price: minPrice || Math.round(price * 0.8),
    max_price: maxPrice || Math.round(price * 1.5),
    is_active: true
  });

  if (error) return { success: false, error: error.message };
  return { success: true };
};

export const buyPlayerFromMarket = async (listingId: string, buyerId: string, buyerTeam: string) => {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase not configured' };
  const supabase = getSupabase();

  // 1. Fetch listing
  const { data: listing, error: fetchError } = await supabase
    .from('transfer_market')
    .select('*')
    .eq('id', listingId)
    .single();

  if (fetchError || !listing) return { success: false, error: 'Listing not found' };

  // 2. Calculate tax and revenue
  const taxAmount = listing.price * TAX_RATE;
  const sellerRevenue = listing.price - taxAmount;

  // 3. Update seller's money
  const { data: sellerProfile } = await supabase.from('profiles').select('money').eq('id', listing.seller_id).single();
  if (sellerProfile) {
    await supabase.from('profiles').update({ 
      money: Number(sellerProfile.money) + sellerRevenue 
    }).eq('id', listing.seller_id);
  }

  // 4. Update player ownership
  await supabase.from('players').update({
    profile_id: buyerId,
    team_name: buyerTeam,
  }).eq('id', listing.player_id);

  // 5. Deactivate listing
  await supabase.from('transfer_market').update({ is_active: false }).eq('id', listingId);

  return { 
    success: true, 
    player: listing.player_data, 
    price: listing.price,
    taxAmount,
    sellerRevenue
  };
};

export const getMarketListings = async () => {
    if (!isSupabaseConfigured()) return [];
    const supabase = getSupabase();
    const { data } = await supabase
        .from('transfer_market')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
    return data || [];
};

export const massListPlayers = async (players: any[], sellerId: string, sellerName: string) => {
    for (const p of players) {
        await listPlayerOnMarket(p, sellerId, sellerName, p.market_value);
    }
    return { success: true, total: players.length };
};

import { generatePlayer } from './playerGenerator';

export const initFreeAgentsOnMarket = async () => {
  if (!isSupabaseConfigured()) {
    // Return early if not configured, local storage handled by context if needed
    return { success: false };
  }
  const supabase = getSupabase();

  // Check current count of free agents
  const { count } = await supabase
    .from('transfer_market')
    .select('*', { count: 'exact', head: true })
    .eq('seller_id', 'free-agent-system')
    .eq('is_active', true);

  if (count !== null && count >= 150) return { success: true, count };

  const needed = 150 - (count || 0);
  const players: any[] = [];
  
  for (let i = 0; i < needed; i++) {
    const pos = (['GK', 'DEF', 'MID', 'FWD'] as const)[Math.floor(Math.random() * 4)];
    const p = generatePlayer(pos);
    players.push({
      player_id: p.id,
      player_data: p,
      seller_id: 'free-agent-system',
      seller_name: 'SERBEST OYUNCU',
      price: p.market_value,
      min_price: Math.round(p.market_value * 0.8),
      max_price: Math.round(p.market_value * 1.5),
      is_active: true
    });
  }

  // Use chunks for large inserts
  const CHUNK_SIZE = 50;
  for (let i = 0; i < players.length; i += CHUNK_SIZE) {
    const chunk = players.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase.from('transfer_market').insert(chunk);
    if (error) {
      console.error('Error seeding free agents chunk:', error);
      return { success: false, error: error.message };
    }
  }

  return { success: true, count: 150 };
};
export const moveTeamToMarket = async () => ({ success: true });
export const listAllSquadOnMarket = async () => ({ success: true, total: 0 });
export const getGlobalLeaderboard = async () => [];
export const placeBid = async () => ({ success: true });
export const assignTeamToManager = async () => {};
export const getTeamSquad = async () => [];
