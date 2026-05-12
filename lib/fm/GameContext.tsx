'use client';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { runTrainingSession } from './trainingEngine';
import { getDefaultGameTactics, getDefaultTrainingState, Player } from './types';
import { 
  loadProfile, loadPlayers, loadActiveTactic, loadTrainingState, loadWatchlist,
  saveProfile, savePlayers, saveActiveTactic, saveTrainingState, saveWatchlist
} from './persistence';
import { simulateHistory } from './historySimulator';
import { MOCK_PLAYERS_POOL, BASAKSEHIR_SQUAD_IDS, BESIKTAS_SQUAD_IDS } from './data';
import { isSupabaseConfigured, getSupabase } from '@/lib/supabase';
import { getBrowserLocale, Locale, translations } from './i18n';
import { generateLocalizedPlayer, getRegionConfig } from './region-generator';

const FMContext = createContext<any>(null);

export const FMProvider = ({ children }: { children: React.ReactNode }) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [profile, setProfileState] = useState<any>(null);

  const setProfile = useCallback((newProfileData: any) => {
    setProfileState(prev => {
      const updated = typeof newProfileData === 'function' ? newProfileData(prev) : newProfileData;
      return updated;
    });
  }, []);

  // Check for completed upgrades when profile or day changes
  useEffect(() => {
    if (!profile) return;
    
    if (profile.active_upgrade_type && profile.current_day >= (profile.active_upgrade_finish_day || 0)) {
       setProfile((prev: any) => {
         if (!prev) return prev;
         const finalProfile = { ...prev };
         if (finalProfile.active_upgrade_type === 'academy') {
           finalProfile.academy_level = (finalProfile.academy_level || 0) + 1;
         } else if (finalProfile.active_upgrade_type === 'stadium') {
           const upId = finalProfile.active_upgrade_id;
           if (upId) {
             const currentUps = { ...(finalProfile.stadium_upgrades || {}) };
             currentUps[upId] = (currentUps[upId] || 1) + 1;
             finalProfile.stadium_upgrades = currentUps;
           }
           finalProfile.stadium_capacity = (finalProfile.stadium_capacity || 0) + 5000;
           finalProfile.reputation = (finalProfile.reputation || 0) + 2;
         }
         
         // Clear upgrade state
         finalProfile.active_upgrade_type = null;
         finalProfile.active_upgrade_id = null;
         finalProfile.active_upgrade_finish_day = null;
         
         return finalProfile;
       });
       alert('İnşaat projesi tamamlandı!');
    }
  }, [profile?.current_day, profile?.active_upgrade_type, profile?.active_upgrade_finish_day, setProfile, profile]);

  // Sync to database
  useEffect(() => {
    if (isSupabaseConfigured() && profile?.id) {
      const supabase = getSupabase();
      supabase.from('profiles').update(profile).eq('id', profile.id);
    }
  }, [profile]);
  const [locale, setLocale] = useState<Locale>(getBrowserLocale());

  useEffect(() => {
    const savedEmail = localStorage.getItem('fm_auth_email');
    if (savedEmail) setAuthEmail(savedEmail);
  }, []);

  useEffect(() => {
    if (authEmail) {
      localStorage.setItem('fm_auth_email', authEmail);
      if (authEmail === 'selimporsuk@gmail.com') {
        localStorage.setItem('fm_admin_mode', 'true');
      } else {
        localStorage.removeItem('fm_admin_mode');
      }
    } else {
      localStorage.removeItem('fm_auth_email');
    }
  }, [authEmail]);
  const [squad, setSquad] = useState<Player[]>([]);
  const [activeTactic, setActiveTactic] = useState<any>(getDefaultGameTactics());
  const [trainingState, setTrainingState] = useState<any>(getDefaultTrainingState());
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [league, setLeague] = useState([]);
  const [selectedTeamProfile, setSelectedTeamProfile] = useState<string | null>(null);
  const [directMessageRecipient, setDirectMessageRecipient] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [matchState, setMatchState] = useState<any>({
    minute: 0,
    score: { home: 0, away: 0 },
    result: null,
    visibleEvents: [],
    matchSummaryEvents: { home: [], away: [] },
    isActive: false,
    isFinished: false,
    isPaused: false,
    playerConditions: {}
  });

  useEffect(() => {
    if (authEmail === 'selimporsuk@gmail.com' || localStorage.getItem('fm_admin_mode') === 'true') {
      setIsAdmin(true);
    } else {
      setIsAdmin(false);
    }
  }, [authEmail]);

  const initTeam = useCallback(async (teamNameInput: string, managerName: string, philosophy: string, color1: string, color2: string) => {
    if (!userId) return;
    setLoading(true);
    try {
      const userRegion = locale || getBrowserLocale();
      const supabase = isSupabaseConfigured() ? getSupabase()! : null;
      let finalTeamName = teamNameInput || '';
      let targetLeagueId = null;
      let targetLeagueName = '4. Lig';
      let npcTeamToReplace = '';

      if (supabase) {
        // 1. Find or Create available 4. Lig group
        let groupFound = false;
        let groupIndex = 1;
        
        while (!groupFound) {
          const leagueName = groupIndex === 1 ? '4. Lig' : `4. Lig ${groupIndex}. Departman`;
          let { data: leagueData } = await supabase.from('leagues').select('id').eq('name', leagueName).single();
          
          if (!leagueData) {
            // Create new department
            const { data: newLeague } = await supabase.from('leagues').insert({ name: leagueName, tier: 4 }).select().single();
            leagueData = newLeague;
            
            // Seed NPC teams for new department (18 teams)
            if (leagueData) {
              const npcTeams = Array.from({ length: 18 }).map((_, i) => ({
                league_id: leagueData.id,
                name: `${leagueName} Kulüp ${i + 1}`,
                is_npc: true,
                strength: 45 + Math.floor(Math.random() * 10)
              }));
              await supabase.from('league_teams').insert(npcTeams);

              // 3. Create Season for the new department (Always start on a Monday for schedule alignment)
              const now = new Date();
              const day = now.getDay(); // 0 is Sun, 1 is Mon
              const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
              const monday = new Date(now.setDate(diff));
              
              const { data: newSeason } = await supabase.from('seasons').insert({
                league_id: leagueData.id,
                year: '2025/26',
                start_date: monday.toISOString().split('T')[0],
                current_tur: 1
              }).select().single();

              if (newSeason) {
                // 4. Generate Fixtures via RPC
                await supabase.rpc('generate_league_fixtures', { p_season_id: newSeason.id });
              }
            }
          }

          if (leagueData) {
            // Check if season exists for this league (even if league already existed)
            const { data: existingSeason } = await supabase.from('seasons').select('id').eq('league_id', leagueData.id).single();
            if (!existingSeason) {
               const now = new Date();
               const day = now.getDay();
               const diff = now.getDate() - day + (day === 0 ? -6 : 1);
               const monday = new Date(now.setDate(diff));

               const { data: bSeason } = await supabase.from('seasons').insert({
                league_id: leagueData.id,
                year: '2025/26',
                start_date: monday.toISOString().split('T')[0],
                current_tur: 1
              }).select().single();
              if (bSeason) {
                await supabase.rpc('generate_league_fixtures', { p_season_id: bSeason.id });
              }
            }

            // Check for available NPC slots
            const { data: availableSlots } = await supabase
              .from('league_teams')
              .select('id, name')
              .eq('league_id', leagueData.id)
              .eq('is_npc', true)
              .is('profile_id', null);

            if (availableSlots && availableSlots.length > 0) {
              // Pick a random slot
              const randomSlot = availableSlots[Math.floor(Math.random() * availableSlots.length)];
              targetLeagueId = leagueData.id;
              targetLeagueName = leagueName;
              npcTeamToReplace = randomSlot.name;
              if (!finalTeamName) finalTeamName = randomSlot.name;
              groupFound = true;
            } else {
              groupIndex++;
              if (groupIndex > 20) break; // Safety
            }
          } else {
            break;
          }
        }
      }

      if (!finalTeamName) finalTeamName = 'İsimsiz Kulüp';

      const newProfile = {
        id: userId,
        team_name: finalTeamName,
        league_name: targetLeagueName,
        manager_name: managerName || authEmail?.split('@')[0] || 'Menajer',
        money: philosophy === 'financial' ? 150000000 : 100000000,
        mg_coins: philosophy === 'legend' ? 500 : 250,
        current_day: 1, 
        ticket_price: 35,
        stadium_capacity: 10000,
        region: userRegion,
        philosophy: philosophy,
        primary_color: color1,
        secondary_color: color2,
        reputation: philosophy === 'reputation' ? 40 : 30, // Lower for 4th league
        academy_level: philosophy === 'youth' ? 3 : 1,
        created_at: new Date().toISOString()
      };
      
      setProfileState(newProfile);
      
      let playersToInsert: any[] = [];

      if (supabase) {
        // Take over or Generate
        const { data: npcPlayers } = await supabase
          .from('players')
          .select('*')
          .eq('team_name', finalTeamName)
          .is('profile_id', null);

        if (npcPlayers && npcPlayers.length > 0) {
          playersToInsert = npcPlayers.map(p => ({
            ...p,
            profile_id: userId,
            user_id: userId
          }));
        }

        // Assign the team to the user in league_teams
        if (targetLeagueId) {
          await supabase.from('league_teams').update({
            profile_id: userId,
            is_npc: false,
            name: finalTeamName,
            strength: 55
          }).eq('league_id', targetLeagueId).eq('name', npcTeamToReplace);
        }
      }

      if (playersToInsert.length === 0) {
        const posCounts = { GK: 2, DEF: 6, MID: 6, FWD: 5 };
        Object.entries(posCounts).forEach(([pos, count]) => {
          for (let i = 0; i < count; i++) {
            const qualityMod = philosophy === 'squad' ? 1.1 : 1.0;
            const p = generateLocalizedPlayer(userRegion as any, finalTeamName, 4, pos as any);
            playersToInsert.push({
              ...p,
              rating: Math.min(94, Math.floor(p.rating * qualityMod)),
              position: pos,
              profile_id: userId,
              team_name: finalTeamName
            });
          }
        });
      }
      
      setSquad(playersToInsert);
      
      // SIMULATE HISTORY ALWAYS
      try {
        const history = await simulateHistory(userId, finalTeamName, playersToInsert);
        const lastSimDay = history.length > 0 ? Math.max(...history.map(m => m.day)) : 1;
        const finalProfile = { ...newProfile, current_day: lastSimDay + 1 };
        setProfileState(finalProfile);

        if (supabase) {
          await supabase.from('profiles').upsert(finalProfile);
          await supabase.from('players').delete().eq('profile_id', userId);
          
          await savePlayers(playersToInsert, userId, finalTeamName);

          for (const m of history) {
            await supabase.from('match_history').insert({
              user_id: userId,
              home_team: m.homeTeam,
              away_team: m.awayTeam,
              score: `${m.homeScore}-${m.awayScore}`,
              match_data: JSON.stringify(m.result),
              created_at: m.date
            });
          }
        } else {
          localStorage.setItem('fm_profile', JSON.stringify(finalProfile));
          localStorage.setItem('fm_squad', JSON.stringify(playersToInsert));
          localStorage.setItem('fm_match_history', JSON.stringify(history));
          localStorage.setItem('fm_last_processed_day', (lastSimDay + 1).toString());
        }
      } catch (err) {
        console.error('History Simulation Error:', err);
      }
    } catch (err) {
      console.error('initTeam Error Details:', err);
      alert('Takım kurulurken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, [userId, locale, authEmail]);

  const refreshData = useCallback(async (id?: string) => {
    const targetId = id || userId;
    if (!targetId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const isConfigured = isSupabaseConfigured();
      const supabase = isConfigured ? getSupabase() : null;
      
      let savedProfile = null;
      let pError = null;

      if (isConfigured && supabase) {
        const result = await supabase.from('profiles').select('*').eq('id', targetId).single();
        savedProfile = result.data;
        pError = result.error;
      }

      const savedTactic = await loadActiveTactic(targetId);
      const savedTraining = await loadTrainingState(targetId);

      // Load League Players (Global Ranking)
      if (isConfigured && supabase) {
        const { data: topPlayers } = await supabase
          .from('players')
          .select('*')
          .order('rating', { ascending: false })
          .limit(100);
        
        if (topPlayers) {
          const mapped = topPlayers.map((p: any) => ({
            ...p,
            rating: p.rating ?? p.klt ?? 60,
            passing: p.passing ?? p.pas ?? 50,
            shooting: p.shooting ?? p.sut ?? 50,
            defending: p.defending ?? p.tk ?? 50,
            speed: p.speed ?? p.hiz ?? 50,
            power: p.power ?? p.guc ?? 50,
            vision: p.vision ?? p.alg ?? 50,
            control: p.control ?? p.top ?? 50,
            heading: p.heading ?? p.kfa ?? 50,
            goalkeeping: p.goalkeeping ?? p.klc ?? 10,
          }));
          setLeague(mapped);
        }
      }

      if (pError || !savedProfile) {
        // NEW USER FLOW: Stop auto-seeding here. ManagerRegistration will handle initTeam.
        setProfileState(null);
        setSquad([]);
        setLoading(false);
        return;
      } else {
        // Backfill for existing users
        const backfilledProfile = {
          ...savedProfile,
          league_name: savedProfile.league_name || '4. Lig',
          primary_color: savedProfile.primary_color || '#ffffff',
          secondary_color: savedProfile.secondary_color || '#000000',
        };
        setProfileState(backfilledProfile);
        const players = await loadPlayers(targetId, savedProfile.team_name);
        if (players && players.length > 0) {
          setSquad(players);
        } else {
          // Profile exists but NO players. This might happen if seeding failed or was skipped.
          // Seed them now.
          const userRegion = savedProfile.region || getBrowserLocale();
          const regionConfig = getRegionConfig(userRegion);
          const team = savedProfile.team_name || regionConfig.teams[0];
          
          const playersToInsert: any[] = [];
          const posCounts = { GK: 2, DEF: 6, MID: 6, FWD: 4 };
          
          Object.entries(posCounts).forEach(([pos, count]) => {
            for (let i = 0; i < count; i++) {
              const p = generateLocalizedPlayer(userRegion, team, 1);
              playersToInsert.push({
                ...p,
                position: pos,
                profile_id: targetId,
                team_name: team
              });
            }
          });
          
          if (isConfigured && supabase) {
            const { data } = await supabase.from('players').insert(playersToInsert).select();
            if (data) setSquad(data);
            else setSquad(playersToInsert);
          } else {
            setSquad(playersToInsert);
          }
        }
      }

      if (savedTactic) setActiveTactic(savedTactic);
      if (savedTraining) setTrainingState(savedTraining);

      const savedWatchlist = await loadWatchlist(targetId);
      if (savedWatchlist && isConfigured && supabase) {
        // PERMANENT WATCHLIST REFINEMENT: Remove retired players
        const { data: activeWatchlistPlayers } = await supabase
          .from('players')
          .select('id, age')
          .in('id', savedWatchlist);
        
        if (activeWatchlistPlayers) {
          const retiredIds = activeWatchlistPlayers.filter(p => (p.age || 0) >= 38).map(p => p.id);
          const validIds = activeWatchlistPlayers.filter(p => (p.age || 0) < 38).map(p => p.id);
          
          if (retiredIds.length > 0) {
            await supabase.from('watchlist').delete().eq('user_id', targetId).in('player_id', retiredIds);
          }
          setWatchlist(validIds);
        } else {
          setWatchlist(savedWatchlist);
        }
      } else if (savedWatchlist) {
        setWatchlist(savedWatchlist);
      }
    } catch (err) {
      console.error('Failed to load FM data:', err);
      // Fallback with random team even on failure if possible
      const region = getBrowserLocale();
      const config = getRegionConfig(region);
      const randomT = config.teams[Math.floor(Math.random() * config.teams.length)];

      setProfile((current: any) => {
        if (!current) {
          return {
            id: targetId,
            team_name: randomT,
            manager_name: 'Misafir Menajer',
            money: 50000000,
            mg_coins: 100,
            ticket_price: 20,
            academy_level: 1,
            reputation: 50,
            stadium_capacity: 5000,
            stadium_upgrades: {},
            current_day: 1,
            created_at: new Date().toISOString()
          };
        }
        return current;
      });
    } finally {
      setLoading(false);
    }
  }, [userId, setProfile]);

  const processFinancials = useCallback((day: number) => {
    setProfile((prev: any) => {
      if (!prev) return prev;
      let newMoney = prev.money || 0;
      const sponsors = prev.sponsors || [];
      const upgrades = prev.stadium_upgrades || {};
      
      // 1. Weekly Sponsor Payouts (Every 7 days)
      if (day % 7 === 0) {
        const weeklyTotal = sponsors.reduce((acc: number, s: any) => acc + s.weeklyPayment, 0);
        newMoney += weeklyTotal;
      }

      // 2. Passive Stadium Income (Daily)
      // Merchandising (Store)
      const storeLvl = upgrades['store'] || 0;
      const storeIncome = storeLvl * 25000;
      
      // VIP Passive (Level 10 bonus)
      const vipLvl = upgrades['vip'] || 0;
      const vipIncome = vipLvl === 10 ? 500000 : (vipLvl * 15000);
      
      newMoney += (storeIncome + vipIncome);

      // 3. Player Wages (Daily)
      const dailyWages = squad.reduce((acc, p) => acc + (p.salary / 30), 0);
      newMoney -= dailyWages;

      // 4. Update Sponsor durations
      const updatedSponsors = sponsors.map((s: any) => ({
        ...s,
        remainingDays: Math.max(0, s.remainingDays - 1)
      })).filter((s: any) => s.remainingDays > 0);

      return {
        ...prev,
        money: Math.max(0, newMoney), // Prevent negative if possible
        sponsors: updatedSponsors
      };
    });
  }, [squad, setProfile]);

  const processScouting = useCallback((day: number) => {
    setTrainingState((prev: any) => {
      if (!prev || !prev.scouting) return prev;
      
      const currentScouting = prev.scouting;
      const updatedScouts = currentScouting.scouts.map((s: any) => {
        if (s.status === 'SCOUTING') {
          const nextDays = Math.max(0, s.remainingDays - 1);
          return { ...s, remainingDays: nextDays };
        }
        return s;
      });

      const finishingScouts = updatedScouts.filter((s: any) => s.status === 'SCOUTING' && s.remainingDays === 0);
      let newPlayers: Player[] = [];

      finishingScouts.forEach((s: any) => {
        // Find continent duration to match back to minStars/region if needed
        // Or just generate 1-3 players per scout
        const playersToFind = 1 + Math.floor(Math.random() * 2); // 1-2 players
        for (let i = 0; i < playersToFind; i++) {
          // Determine region from scout location
          let region: any = 'TR'; // Default
          if (s.location === 'AVRUPA') region = 'EN';
          else if (s.location === 'GÜNEY AMERİKA') region = 'BR';
          else if (s.location === 'AFRİKA') region = 'NG' as any; // Approximate
          else if (s.location === 'ASYA') region = 'CN' as any;
          else if (s.location === 'KUZEY AMERİKA') region = 'US' as any;

          // Quality based on scout stars
          // s.stars 1: ~60 rating, 5: ~85 rating
          const minRating = 40 + (s.stars * 8);
          const p = generateLocalizedPlayer(region, 'Serbest', 1);
          newPlayers.push({
            ...p,
            rating: Math.max(minRating, p.rating),
            scouted: true,
            scouting_stars: s.stars
          });
        }
        s.status = 'IDLE';
        s.location = undefined;
      });

      return {
        ...prev,
        scouting: {
          ...currentScouting,
          scouts: updatedScouts,
          foundPlayersPool: [...(currentScouting.foundPlayersPool || []), ...newPlayers]
        }
      };
    });
  }, [setTrainingState]);

  // Financials and Day end processing
  useEffect(() => {
    if (!profile) return;
    
    // Check if a new day has started in game terms (this is a simplified check)
    // In a real multi-user app, this would be server-side.
    const lastProcessedDay = parseInt(localStorage.getItem('fm_last_processed_day') || '0');
    if (profile.current_day > lastProcessedDay) {
      processFinancials(profile.current_day);
      processScouting(profile.current_day);
      localStorage.setItem('fm_last_processed_day', profile.current_day.toString());
    }
  }, [profile?.current_day, processFinancials, processScouting, profile]);

  const addMatchRevenue = useCallback((isHome: boolean) => {
    setProfile((prev: any) => {
      if (!prev || !isHome) return prev;
      
      const upgrades = prev.stadium_upgrades || {};
      const capacityLvl = upgrades['capacity'] || 0;
      const capacity = 5000 + (capacityLvl * 10000);
      
      // Assume 90% attendance on average
      const attendance = Math.floor(capacity * 0.9);
      const ticketPrice = 50 + (capacityLvl * 10);
      const ticketRevenue = attendance * ticketPrice;
      
      // Food & Beverage (Utensils/Restaurant if added, but let's use a base anyway)
      const fbRevenue = attendance * 15;
      
      const totalMatchRevenue = ticketRevenue + fbRevenue;
      
      return {
        ...prev,
        money: (prev.money || 0) + totalMatchRevenue
      };
    });
  }, [setProfile]);

  const negotiatePurchase = useCallback(async (player: Player, offerPrice: number) => {
    if (!profile) return { success: false, reason: 'Profil bulunamadı' };
    
    // Logic: Clubs reject if offer is < 80% market value
    // Accept if > 120%
    // Random between 80% and 120%
    const ratio = offerPrice / player.market_value;
    let accepted = false;
    let counterOffer = 0;

    if (ratio >= 1.2) {
      accepted = true;
    } else if (ratio < 0.8) {
      accepted = false;
      return { success: false, reason: 'Kulüp bu düşük teklifi hakaret olarak gördü ve masadan kalktı.' };
    } else {
      // Small chance of acceptance, otherwise counter offer
      const chance = (ratio - 0.8) / 0.4; // 0 to 1
      if (Math.random() < chance * 0.5) {
        accepted = true;
      } else {
        counterOffer = Math.round(player.market_value * (1.1 + Math.random() * 0.1));
        return { success: false, reason: `Kulüp teklifi yetersiz buldu. Karşı teklif: ${counterOffer.toLocaleString()} TL`, counterOffer };
      }
    }

    if (accepted) {
      // Commissions and Bonuses
      const agentCommission = offerPrice * 0.05;
      const signingBonus = offerPrice * 0.03;
      const totalCost = offerPrice + agentCommission + signingBonus;

      if (profile.money < totalCost) {
        return { success: false, reason: `Yetersiz bütçe. Toplam maliyet (Komisyonlar dahil): ${totalCost.toLocaleString()} TL` };
      }

      // Complete Transaction
      setSquad(prev => [...prev, { ...player, profile_id: profile.id, team_name: profile.team_name }]);
      setProfile((prev: any) => ({ ...prev, money: prev.money - totalCost }));

      if (isSupabaseConfigured()) {
        const supabase = getSupabase();
        await supabase.from('players').update({ 
          profile_id: profile.id, 
          team_name: profile.team_name,
          is_for_sale: false 
        }).eq('id', player.id);
        await supabase.from('profiles').update({ money: profile.money - totalCost }).eq('id', profile.id);
      }

      return { success: true, totalCost, agentCommission, signingBonus };
    }

    return { success: false, reason: 'Bilinmeyen bir hata oluştu.' };
  }, [profile, setProfile, setSquad]);

  const addSponsor = useCallback(async (sponsor: any) => {
    setProfile((prev: any) => ({
      ...prev,
      sponsors: [...(prev.sponsors || []), sponsor]
    }));
  }, [setProfile]);

  const sellPlayer = useCallback(async (player: Player) => {
    if (!profile) return;
    
    const taxRate = 0.025;
    const salePrice = player.market_value;
    const taxAmount = salePrice * taxRate;
    const netRevenue = salePrice - taxAmount;

    // 1. Remove from squad
    setSquad(prev => prev.filter(p => p.id !== player.id));
    
    // 2. Add money to profile
    setProfile(prev => ({
      ...prev,
      money: (prev.money || 0) + netRevenue
    }));

    // 3. Update in Supabase (Mark as free agent or handled by system)
    if (isSupabaseConfigured()) {
      const supabase = getSupabase();
      // Record transaction? For now just move player to system
      await supabase.from('players').update({ 
        club: 'Transfer Listesi', 
        team_name: 'Transfer Listesi', 
        profile_id: null,
        is_for_sale: false 
      }).eq('id', player.id);
      
      // Update profile money in DB
      await supabase.from('profiles').update({ 
        money: (profile.money || 0) + netRevenue 
      }).eq('id', profile.id);
    }
    
    return { success: true, netRevenue, taxAmount };
  }, [profile, setProfile]);

  const scoutPlayer = useCallback(async (playerId: string, playerObj?: Player) => {
    if (!profile || (profile.money || 0) < 150000) return { success: false, reason: 'Yetersiz bütçe (150.000 TL gerekli)' };

    const newMoney = (profile.money || 0) - 150000;
    
    // Find player in squad or use provided object
    const targetPlayer = squad.find(p => p.id === playerId) || playerObj;
    
    if (!targetPlayer) return { success: false, reason: 'Oyuncu bulunamadı' };

    // Calculate accuracy
    const scoutCount = (targetPlayer.scouting_count || 0) + 1;
    const scoutStars = trainingState?.scouting?.stars || 1;
    const accuracy = Math.min(0.95, 0.2 + (scoutCount * 0.1) + (scoutStars * 0.05));
    
    const isCorrect = Math.random() < accuracy;
    
    let guessedStars = 3;
    const actualStars = Math.max(1, Math.min(5, Math.ceil((targetPlayer.potential || 70) / 20)));
    guessedStars = actualStars;
    if (!isCorrect) {
      // If wrong, deviate by 1-2 stars
      const offset = Math.random() < 0.5 ? 1 : -1;
      guessedStars = Math.max(1, Math.min(5, actualStars + offset));
    }

    const updatedPlayer = { 
      ...targetPlayer, 
      scouted: true, 
      scouting_stars: guessedStars,
      scouting_count: scoutCount
    };

    // Update squad if player is in it
    if (squad.find(p => p.id === playerId)) {
      setSquad(prev => prev.map(p => p.id === playerId ? updatedPlayer : p));
    }
    
    // Update profile money
    setProfile((prev: any) => ({ ...prev, money: newMoney }));

    // Update in Supabase
    if (isSupabaseConfigured()) {
      const supabase = getSupabase();
      await supabase.from('players').update({ 
        scouted: true, 
        scouting_stars: guessedStars, 
        scouting_count: scoutCount
      }).eq('id', playerId);
      await supabase.from('profiles').update({ money: newMoney }).eq('id', profile.id);
    }

    return { success: true, player: updatedPlayer };
  }, [profile, trainingState, setProfile, squad]);

  const playFriendlyMatch = useCallback(async (isPaid: boolean = false) => {
    if (!profile) return { success: false, reason: 'Profil bulunamadı' };
    
    if (isPaid && (profile.mg_coins || 0) < 1) {
      return { success: false, reason: 'Yetersiz MG Coin (1 MG Coin gerekli)' };
    }

    const newMG = isPaid ? (profile.mg_coins || 0) - 1 : (profile.mg_coins || 0);
    
    // Simulate Match
    const homeScore = Math.floor(Math.random() * 4);
    const awayScore = Math.floor(Math.random() * 4);
    
    // Apply Training Bonus (2x) as requested
    const { updatedSquad, results } = runTrainingSession(squad, trainingState, 2.0);
    
    setSquad(updatedSquad);
    setProfile((prev: any) => ({ ...prev, mg_coins: newMG }));
    
    if (isSupabaseConfigured()) {
      const supabase = getSupabase();
      await supabase.from('profiles').update({ mg_coins: newMG }).eq('id', profile.id);
      
      await supabase.from('friendly_matches').insert({
        home_team_id: profile.id,
        home_score: homeScore,
        away_score: awayScore,
        match_data: { results, simulated: true }
      });
      
      // Batch update players would be better but let's do critical sync
      for (const p of updatedSquad) {
         await supabase.from('players').update({
           rating: p.rating,
           potential: p.potential,
           speed: p.speed,
           power: p.power,
           passing: p.passing,
           shooting: p.shooting,
           defending: p.defending,
           vision: p.vision,
           control: p.control,
           cond: p.cond,
           form: p.form
         }).eq('id', p.id);
      }
    }
    
    return { success: true, homeScore, awayScore, results };
  }, [profile, squad, trainingState, setProfile]);

  const toggleWatchlist = useCallback(async (player: Player) => {
    if (!profile || !player) return;
    
    // Retirement check
    if ((player.age || 0) >= 38) {
      alert('Emekli olmuş oyuncular izleme listesine eklenemez.');
      return;
    }

    const playerId = player.id;
    const isWatched = watchlist.includes(playerId);
    const newWatchlist = isWatched 
      ? watchlist.filter(id => id !== playerId)
      : [...watchlist, playerId];
    
    setWatchlist(newWatchlist);
    saveWatchlist(profile.id, newWatchlist);
 
    if (isSupabaseConfigured()) {
      const supabase = getSupabase();
      try {
        if (isWatched) {
          await supabase.from('watchlist').delete().eq('user_id', profile.id).eq('player_id', playerId);
        } else {
          // CRITICAL: Ensure player exists in 'players' table first due to FK constraint
          const { data: existingPlayer } = await supabase.from('players').select('id').eq('id', playerId).single();
          
          if (!existingPlayer) {
            // Insert player data if missing
            await supabase.from('players').insert({
              ...player,
              profile_id: null, // It's a scouted/free player, not owned by user yet
              scouted: true // Mark as scouted since they are in watchlist
            });
          }
          
          await supabase.from('watchlist').insert({ user_id: profile.id, player_id: playerId });
        }
      } catch (err) {
        console.error('Watchlist sync error:', err);
      }
    }
  }, [profile, watchlist]);

  // Initial load
  useEffect(() => {
    const generateUUID = () => {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
    };

    const savedId = typeof window !== 'undefined' ? localStorage.getItem('fm_user_id') : null;
    
    // If we have an ID but it's not a UUID, and Supabase is configured, we might need a new one
    // However, for consistency, let's just ensure NEW users get a UUID.
    const defaultId = savedId || generateUUID();
    setUserId(defaultId);
  }, []);

  useEffect(() => {
    if (userId) {
      localStorage.setItem('fm_user_id', userId);
      refreshData(userId);
    }
  }, [userId, refreshData]);

  // Default check if no profile exists - DISABLE AUTO SEED TO PREFER REGISTRATION
  useEffect(() => {
    if (!loading && !profile && userId) {
      // Don't auto-seed anymore, let ManagerRegistration handle it
      return;
    }
  }, [loading, profile, userId]);

  // Auto-save logic
  useEffect(() => {
    if (userId && profile) {
      saveProfile(profile);
    }
  }, [profile, userId]);

  useEffect(() => {
    if (userId && squad.length > 0) {
      savePlayers(squad, userId, profile?.team_name || 'Başakşehir');
    }
  }, [squad, userId, profile?.team_name]);

  useEffect(() => {
    if (userId && activeTactic) {
      saveActiveTactic(userId, activeTactic);
    }
  }, [activeTactic, userId]);

  useEffect(() => {
    if (userId && trainingState) {
      saveTrainingState(userId, trainingState);
    }
  }, [trainingState, userId]);

  return (
    <FMContext.Provider value={{
      userId, setUserId,
      authEmail, setAuthEmail,
      isAdmin,
      profile, setProfile,
      squad, setSquad,
      activeTactic, setActiveTactic,
      trainingState, setTrainingState,
      league, setLeague,
      selectedTeamProfile, setSelectedTeamProfile,
      directMessageRecipient, setDirectMessageRecipient,
      loading, refreshData,
      sellPlayer, scoutPlayer, playFriendlyMatch,
      watchlist, toggleWatchlist,
      negotiatePurchase, addSponsor, initTeam,
      matchState, setMatchState,
      activeTab, setActiveTab
    }}>
      {children}
    </FMContext.Provider>
  );
};

export const useFM = () => useContext(FMContext);
