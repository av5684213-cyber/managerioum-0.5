'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Swords, Clock, Trophy, Users, Zap, Shield } from 'lucide-react';
import { useFM } from '@/lib/fm/GameContext';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { formatCurrency } from '@/lib/fm/valuation';
import { generateLocalizedPlayer } from '@/lib/fm/region-generator';
import { simulateMatch } from '@/lib/fm/matchEngine';
import { Player } from '@/lib/fm/types';

export function FriendlyMatchTab() {
  const { profile, setProfile, squad, setSquad, playFriendlyMatch, setMatchState, setActiveTab, activeTactic } = useFM();
  const [inQueue, setInQueue] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [matchResult, setMatchResult] = useState<any>(null);

  const startLiveFriendly = async (isPaid: boolean = false) => {
    if (!profile || !squad.length) return;
    
    setLoading(true);
    
    // 1. Generate Opponent
    const opponentTeamName = isPaid ? "Yıldızlar karması" : "Yerel Rakip";
    const opponentSquad: Player[] = [];
    const posCounts = { GK: 1, DEF: 4, MID: 4, FWD: 2 };
    
    Object.entries(posCounts).forEach(([pos, count]) => {
      for (let i = 0; i < count; i++) {
        const rating = isPaid ? (70 + Math.floor(Math.random() * 15)) : (60 + Math.floor(Math.random() * 15));
        const p = generateLocalizedPlayer(profile.region || 'tr', opponentTeamName, 1, pos as any);
        opponentSquad.push({ ...p, rating });
      }
    });

    // 2. Simulate Result
    const result = simulateMatch(squad, opponentSquad, { 
      homeTactics: activeTactic, 
      activeTactic 
    });

    // 3. Set Match State
    setMatchState({
      minute: 0,
      score: { home: 0, away: 0 },
      result: result,
      visibleEvents: [],
      matchSummaryEvents: { home: [], away: [] },
      isActive: true,
      isFinished: false,
      isPaused: false,
      playerConditions: squad.reduce((acc, p) => ({ ...acc, [p.id]: p.cond || 100 }), {}),
      isFriendly: true
    });

    // 4. Switch Tab
    setActiveTab('matchday');
    setLoading(false);
  };

  useEffect(() => {
    fetchHistory();
    checkQueueStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (inQueue && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setInQueue(false);
            removeFromQueue();
            return 300;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inQueue, timeLeft]);

  const fetchHistory = async () => {
    if (!isSupabaseConfigured() || !profile) return;
    const supabase = getSupabase();
    const { data } = await supabase
      .from('friendly_matches')
      .select('*')
      .or(`home_team_id.eq.${profile.id},away_team_id.eq.${profile.id}`)
      .order('played_at', { ascending: false })
      .limit(10);
    if (data) setHistory(data);
  };

  const checkQueueStatus = async () => {
    if (!isSupabaseConfigured() || !profile) return;
    const supabase = getSupabase();
    const { data } = await supabase
      .from('friendly_queue')
      .select('*')
      .eq('user_id', profile.id)
      .single();
    
    if (data) {
      const expires = new Date(data.expires_at).getTime();
      const now = new Date().getTime();
      const diff = Math.floor((expires - now) / 1000);
      if (diff > 0) {
        setInQueue(true);
        setTimeLeft(diff);
      } else {
        removeFromQueue();
      }
    }
  };

  const removeFromQueue = async () => {
    if (!isSupabaseConfigured() || !profile) return;
    const supabase = getSupabase();
    await supabase.from('friendly_queue').delete().eq('user_id', profile.id);
  };

  const handleJoinQueue = async () => {
    if (!profile) return;
    setLoading(true);
    
    // Simulate matchmaking delay
    setTimeout(async () => {
      await startLiveFriendly(false);
    }, 2000);
  };

  const handlePaidOffer = async () => {
    if (!profile) return;
    if ((profile.mg_coins || 0) < 1) {
      alert('Yetersiz MG Coin!');
      return;
    }

    if (confirm('1 MG Coin karşılığında hazırlık maçı yapmak istiyor musunuz? Oyuncularınız 2x antrenman puanı kazanacak.')) {
      setProfile((prev: any) => ({ ...prev, mg_coins: prev.mg_coins - 1 }));
      await startLiveFriendly(true);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      className="space-y-8"
    >
      <div className="bg-zinc-900/40 border border-white/5 rounded-[2.5rem] p-8 backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4 text-center md:text-left">
            <h2 className="text-3xl font-black italic uppercase tracking-tighter">Hazırlık Maçı Merkezi</h2>
            <p className="text-sm text-white/50 max-w-md">
              Kadro uyumunu artırmak ve oyuncularınızı formda tutmak için hazırlık maçları yapın. 
              <span className="text-emerald-400 block mt-1">+10% Pozisyon Uyum & Match Fitness</span>
              <span className="text-red-400 block">-5% Kondisyon Kaybı</span>
            </p>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="text-5xl font-black font-mono text-white/10 tracking-[0.2em]">
              {formatTime(timeLeft)}
            </div>
            <div className="flex gap-4">
              <button 
                onClick={handlePaidOffer}
                disabled={loading}
                className="px-8 py-4 bg-amber-500 text-black rounded-2xl text-xs font-black uppercase tracking-widest hover:scale-105 transition-all flex items-center gap-2 shadow-[0_10px_30px_rgba(245,158,11,0.2)]"
              >
                <Zap size={14} /> Hazırlık Maçı Teklif Et (1 MG)
              </button>
              
              <button 
                onClick={handleJoinQueue}
                disabled={inQueue || loading}
                className={`px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${inQueue ? 'bg-white/10 text-white/40' : 'bg-emerald-500 text-black hover:scale-105 shadow-[0_10px_30px_rgba(16,185,129,0.2)]'}`}
              >
                {inQueue ? 'SIRADASINIZ...' : 'Hazırlık Maçı Sırasına Gir'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-zinc-900/40 border border-white/5 rounded-[2rem] overflow-hidden">
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-widest text-white/40 flex items-center gap-2">
              <Clock size={14} /> Geçmiş Hazırlık Maçları
            </h3>
          </div>
          <div className="p-4">
            {history.length === 0 ? (
              <div className="py-12 text-center opacity-20 italic text-sm">Henüz maç oynamadınız.</div>
            ) : (
              <div className="space-y-3">
                {history.map((m) => (
                  <div key={m.id} className="bg-white/5 p-4 rounded-xl flex items-center justify-between border border-white/5">
                    <div className="text-xs font-black uppercase italic">{m.home_team_id === profile?.id ? 'KENDİ EVİN' : 'DEPLASMAN'}</div>
                    <div className="flex items-center gap-4 bg-black/40 px-6 py-2 rounded-full border border-white/10 font-mono text-xl font-black">
                      <span className={m.home_score > m.away_score ? 'text-emerald-400' : ''}>{m.home_score}</span>
                      <span className="text-white/20">-</span>
                      <span className={m.away_score > m.home_score ? 'text-emerald-400' : ''}>{m.away_score}</span>
                    </div>
                    <div className="text-[10px] text-white/40 font-bold uppercase">{new Date(m.played_at).toLocaleDateString()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-zinc-900/40 border border-white/5 rounded-[2rem] p-8 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center text-emerald-500 mb-2">
            <Shield size={32} />
          </div>
          <h4 className="text-lg font-black italic uppercase">Kulüp Gelişimi</h4>
          <p className="text-xs text-white/40 leading-relaxed max-w-xs">
            Hazırlık maçları takımınızın birbirine alışmasını sağlar. Sakatlık riski daha düşüktür ancak kondisyon kaybı devam eder.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
