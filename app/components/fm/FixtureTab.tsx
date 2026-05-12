'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Clock, ChevronRight, Zap, RefreshCw } from 'lucide-react';
import { loadFixtures, loadMatchHistory } from '@/lib/fm/persistence';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { GameCycleManager } from '@/lib/fm/GameCycleManager';

interface Fixture {
  id: string;
  tur: number;
  home_team_id: string;
  away_team_id: string;
  match_date: string;
  match_time: string;
  status: 'scheduled' | 'live' | 'finished' | 'user_pending';
  home_score: number;
  away_score: number;
  home?: { name: string };
  away?: { name: string };
}

interface FixtureTabProps {
  teamName: string;
  teamId: string;
  currentWeek: number;
  onNavigateToMatch?: () => void;
}

export default function FixtureTab({ teamName, teamId, currentWeek, onNavigateToMatch }: FixtureTabProps) {
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'played'>('all');
  const [selectedTur, setSelectedTur] = useState<number>(1);
  const [userTeamId, setUserTeamId] = useState<string | null>(null);
  const cycleStatus = GameCycleManager.getStatus();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      if (!isSupabaseConfigured()) {
        const history = await loadMatchHistory(teamId);
        const mapped: Fixture[] = (history || []).map((m: any) => ({
          id: m.id,
          tur: m.day || 1,
          home_team_id: m.homeTeam === teamName ? 'user' : 'ai',
          away_team_id: m.awayTeam === teamName ? 'user' : 'ai',
          match_date: m.date,
          match_time: '12:00',
          status: 'finished',
          home_score: m.homeScore,
          away_score: m.awayScore,
          home: { name: m.homeTeam },
          away: { name: m.awayTeam }
        }));
        setFixtures(mapped);
        setUserTeamId('user');
        setLoading(false);
        return;
      }

      const supabase = getSupabase();
      
      // 1. Find the user's team ID
      const { data: teamData } = await supabase
        .from('league_teams')
        .select('id')
        .eq('profile_id', teamId)
        .single();
      
      const targetTeamId = teamData?.id;
      setUserTeamId(targetTeamId);

      // 2. Load fixtures
      const allFixtures = await loadFixtures(targetTeamId || '');
      
      // FALLBACK: If no fixtures table entries but history exists, show history as played fixtures
      if (allFixtures.length === 0) {
        const history = await loadMatchHistory(teamId);
        const mapped: Fixture[] = (history || []).map((m: any) => ({
          id: m.id,
          tur: m.day || 1,
          home_team_id: m.homeTeam === teamName ? (targetTeamId || 'user') : 'ai',
          away_team_id: m.awayTeam === teamName ? (targetTeamId || 'user') : 'ai',
          match_date: m.date,
          match_time: '12:00',
          status: 'finished',
          home_score: parseInt(m.score?.split('-')[0] || m.homeScore || '0'),
          away_score: parseInt(m.score?.split('-')[1] || m.awayScore || '0'),
          home: { name: m.homeTeam },
          away: { name: m.awayTeam }
        }));
        setFixtures(mapped.sort((a, b) => a.tur - b.tur));
        
        const lastTur = mapped.length > 0 ? Math.max(...mapped.map(f => f.tur)) : 0;
        setSelectedTur(Math.min(34, lastTur + 1));
      } else {
        setFixtures(allFixtures);
        // Determine the current tur/week from fixtures if not provided
        const playedTurs = allFixtures.filter(f => f.status === 'finished').map(f => f.tur);
        const lastPlayedTur = playedTurs.length > 0 ? Math.max(...playedTurs) : 0;
        const initialTur = Math.min(34, lastPlayedTur + 1);
        setSelectedTur(initialTur);
      }
      
    } catch (err) {
      console.error('Fixture loading error:', err);
    } finally {
      setLoading(false);
    }
  }, [teamId, teamName]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredFixtures = fixtures.filter(f => {
    const isPlayed = f.status === 'finished';
    if (filter === 'upcoming') return !isPlayed;
    if (filter === 'played') return isPlayed;
    return f.tur === selectedTur;
  });

  const nextMatch = fixtures.find(f => f.status === 'scheduled' || f.status === 'user_pending' || f.status === 'live');
  const turs = Array.from({ length: 34 }, (_, i) => i + 1);

  return (
    <div className="flex flex-col h-full bg-black rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl">
      {/* Header */}
      <div className="p-8 bg-zinc-900/50 border-b border-white/5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-1.5 h-6 bg-besiktas-red rounded-full shadow-[0_0_10px_#e30613]" />
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">MAÇ TAKVİMİ</h2>
            </div>
            <div className="flex items-center gap-4">
               <p className="text-[10px] text-white/40 font-black uppercase tracking-[0.3em]">
                 {teamName} • SEZON FİKSTÜRÜ
               </p>
               {cycleStatus.phase === 'LIVE_MATCH' && (
                 <div className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/30 rounded-full animate-pulse">
                   <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                   <span className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">CANLI MAÇ GÜNÜ</span>
                 </div>
               )}
            </div>
          </div>

          <div className="flex items-center gap-2 bg-black/40 p-1.5 rounded-2xl border border-white/5">
            {(['all', 'upcoming', 'played'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  filter === f ? 'bg-white text-black shadow-lg scale-105' : 'text-white/40 hover:text-white hover:bg-white/5'
                }`}
              >
                {f === 'all' ? 'Haftalık' : f === 'upcoming' ? 'Gelenler' : 'Geçmiş'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filter === 'all' && (
        <div className="px-8 py-4 bg-zinc-900/30 border-b border-white/5 overflow-x-auto no-scrollbar scroll-smooth">
          <div className="flex gap-2 min-w-max">
            {turs.map(tur => (
              <button
                key={tur}
                onClick={() => setSelectedTur(tur)}
                className={`w-12 h-14 flex flex-col items-center justify-center rounded-xl border transition-all relative ${
                  selectedTur === tur 
                    ? 'bg-besiktas-red border-besiktas-red text-white shadow-lg shadow-besiktas-red/30' 
                    : 'bg-black/20 border-white/5 text-white/40 hover:border-white/20'
                }`}
              >
                <span className="text-[9px] font-black uppercase tracking-tighter opacity-50">HFT</span>
                <span className="text-sm font-black">{tur}</span>
                {fixtures.some(f => f.tur === tur && f.status === 'finished') && (
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-white/20 rounded-full" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-gradient-to-b from-black via-zinc-900/40 to-black">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <RefreshCw className="w-8 h-8 text-besiktas-red animate-spin" />
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20">Veriler İşleniyor...</p>
          </div>
        ) : (
          <div className="p-8 space-y-8 max-w-5xl mx-auto">
            {/* Spotlight: Next Match */}
            {nextMatch && filter !== 'played' && (
               <motion.div 
                 initial={{ opacity: 0, y: 30 }}
                 animate={{ opacity: 1, y: 0 }}
                 className="relative group mb-12"
               >
                 <div className="absolute -inset-1 bg-gradient-to-r from-besiktas-red to-zinc-600 rounded-[2rem] blur opacity-10 group-hover:opacity-20 transition duration-1000" />
                 <div className="relative bg-zinc-900 border border-white/10 rounded-[2rem] overflow-hidden shadow-2xl">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-besiktas-red to-transparent opacity-50" />
                    
                    <div className="px-10 py-10 flex flex-col md:flex-row items-center justify-between gap-10">
                       <div className="text-center md:text-left flex-1">
                          <div className="flex items-center gap-3 mb-4">
                            <span className="px-2 py-0.5 bg-besiktas-red text-white text-[8px] font-black uppercase tracking-widest rounded-sm">SIRADAKİ</span>
                            <div className="h-px flex-1 bg-white/5" />
                          </div>
                          
                          <div className="flex flex-col gap-1">
                            <h3 className="text-4xl font-black italic text-white uppercase tracking-tighter leading-none mb-2">
                              {nextMatch.home_team_id === userTeamId ? nextMatch.away?.name : nextMatch.home?.name}
                            </h3>
                            <div className="flex items-center gap-2">
                              <span className="text-white/20 text-xl font-black italic tracking-widest">VS</span>
                              <span className="text-xl font-black text-besiktas-red italic">KENDİ EKİBİN</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 mt-8 p-4 bg-black/40 rounded-2xl border border-white/5">
                             <div className="flex items-center gap-3">
                               <div className="w-8 h-8 rounded-lg bg-besiktas-red/10 flex items-center justify-center text-besiktas-red">
                                 <Calendar size={16} />
                               </div>
                               <div className="flex flex-col">
                                 <span className="text-[8px] text-white/30 font-black uppercase tracking-widest">TARİH</span>
                                 <span className="text-[11px] font-bold text-white uppercase">{nextMatch.match_date ? format(new Date(nextMatch.match_date), 'd MMMM EEEE', { locale: tr }) : 'TBA'}</span>
                               </div>
                             </div>
                             <div className="w-px h-8 bg-white/5 hidden md:block" />
                             <div className="flex items-center gap-3">
                               <div className="w-8 h-8 rounded-lg bg-besiktas-red/10 flex items-center justify-center text-besiktas-red">
                                 <Clock size={16} />
                               </div>
                               <div className="flex flex-col">
                                 <span className="text-[8px] text-white/30 font-black uppercase tracking-widest">BAŞLAMA SAATİ</span>
                                 <span className="text-[11px] font-bold text-white uppercase">{nextMatch.match_time}</span>
                               </div>
                             </div>
                          </div>
                       </div>

                       <div className="flex flex-col items-center gap-4">
                          {onNavigateToMatch && (cycleStatus.phase === 'LIVE_MATCH' || cycleStatus.phase === 'PRE_MATCH') ? (
                            <button 
                              onClick={onNavigateToMatch}
                              className="px-8 py-3 bg-white text-black text-[10px] font-black uppercase tracking-[0.2em] rounded-xl hover:bg-emerald-400 transition-all shadow-2xl flex items-center gap-3 group/btn"
                            >
                              <Zap size={14} className="group-hover:fill-current" /> MAÇ ODASINA GİT
                            </button>
                          ) : (
                            <div className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl">
                               <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">MAÇ GÜNÜ BEKLENİYOR</span>
                            </div>
                          )}
                          <p className="text-[8px] font-bold text-white/20 uppercase tracking-[0.3em]">Hafta {nextMatch.tur} Mücadelesi</p>
                       </div>
                    </div>
                 </div>
               </motion.div>
            )}

            {/* Fixture List */}
            <div className="grid grid-cols-1 gap-4">
              <AnimatePresence mode="popLayout">
                {filteredFixtures.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-20 bg-zinc-900/20 rounded-[2rem] border border-dashed border-white/10">
                    <Calendar className="w-12 h-12 text-white/5 mb-4" />
                    <p className="text-xs font-bold text-white/30 uppercase tracking-widest">İlgili hafta için maç bulunamadı</p>
                  </div>
                ) : filteredFixtures.map((fixture, idx) => {
                  const isUserMatch = fixture.home_team_id === userTeamId || fixture.away_team_id === userTeamId;
                  const matchDate = new Date(fixture.match_date);
                  
                  return (
                    <motion.div
                      key={fixture.id}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: idx * 0.05 }}
                      className={`group p-6 rounded-2xl border transition-all relative overflow-hidden ${
                        isUserMatch 
                          ? 'bg-zinc-900/60 border-white/10 hover:border-besiktas-red/50' 
                          : 'bg-black/40 border-white/5 opacity-60 grayscale-[0.5] hover:opacity-100 hover:grayscale-0'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
                        {/* Time Left Side */}
                        <div className="w-full md:w-32 flex flex-col items-center md:items-start gap-1 shrink-0 border-b md:border-b-0 md:border-r border-white/5 pb-4 md:pb-0">
                           <div className="flex items-center gap-2 text-white/80 mb-1">
                             <Clock size={12} className={fixture.status === 'live' ? 'text-emerald-400' : 'text-besiktas-red'} />
                             <span className={`text-xs font-black font-mono ${fixture.status === 'live' ? 'text-emerald-400' : ''}`}>
                               {fixture.match_time}
                             </span>
                           </div>
                           <div className="text-[9px] font-black uppercase text-white/40 tracking-tight">
                             {format(matchDate, 'd MMM', { locale: tr })}
                           </div>
                        </div>

                        {/* Match Result / Score */}
                        <div className="flex-1 flex items-center justify-center gap-8 w-full px-4">
                          <div className="flex-1 text-right flex items-center justify-end gap-4">
                            <span className={`text-sm md:text-base font-black uppercase italic tracking-tighter transition-all ${
                              fixture.home_team_id === userTeamId ? 'text-white' : 'text-white/40 group-hover:text-white/60'
                            }`}>
                              {fixture.home?.name || '---'}
                            </span>
                          </div>

                          <div className="flex flex-col items-center gap-2 shrink-0">
                            <div className={`w-20 md:w-24 h-12 rounded-xl flex items-center justify-center gap-3 bg-black border border-white/10 shadow-inner group-hover:border-white/20 transition-all ${
                              fixture.status === 'live' ? 'ring-1 ring-emerald-500/50' : ''
                            }`}>
                              <span className={`text-xl md:text-2xl font-black ${fixture.status === 'scheduled' ? 'text-white/10' : 'text-white'}`}>
                                {fixture.status === 'scheduled' ? '-' : fixture.home_score}
                              </span>
                              <span className="text-white/10 font-black italic">:</span>
                              <span className={`text-xl md:text-2xl font-black ${fixture.status === 'scheduled' ? 'text-white/10' : 'text-white'}`}>
                                {fixture.status === 'scheduled' ? '-' : fixture.away_score}
                              </span>
                            </div>
                            
                            {fixture.status === 'live' && (
                              <div className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full animate-pulse">
                                <span className="text-[7px] font-black text-emerald-500 uppercase tracking-widest">DRM: CANLI</span>
                              </div>
                            )}
                          </div>

                          <div className="flex-1 text-left flex items-center justify-start gap-4">
                            <span className={`text-sm md:text-base font-black uppercase italic tracking-tighter transition-all ${
                              fixture.away_team_id === userTeamId ? 'text-white' : 'text-white/40 group-hover:text-white/60'
                            }`}>
                              {fixture.away?.name || '---'}
                            </span>
                          </div>
                        </div>

                        {/* Right Action */}
                        <div className="shrink-0">
                           <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-white/10 transition-colors">
                              <ChevronRight size={18} className="text-white/20 group-hover:text-white" />
                           </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const RefreshCw = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>
);
