'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Mail, 
  DollarSign, 
  Users, 
  MapPin, 
  User, 
  TrendingUp,
  ShieldCheck,
  Zap,
  ChevronRight
} from 'lucide-react';
import { Player, LeagueTeam } from '@/lib/fm/types';
import Image from 'next/image';
import { useFM } from '@/lib/fm/GameContext';
import { isSupabaseConfigured, getSupabase } from '@/lib/supabase';

interface TeamProfileModalProps {
  teamName: string;
  onClose: () => void;
  onMessage: (team: any) => void;
  onOffer: (player: Player) => void;
}

export default function TeamProfileModal({ teamName, onClose, onMessage, onOffer }: TeamProfileModalProps) {
  const { profile, setProfile, refreshData } = useFM();
  const [teamData, setTeamData] = useState<any>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [takeoverLoading, setTakeoverLoading] = useState(false);

  useEffect(() => {
    const fetchTeam = async () => {
      try {
        const response = await fetch(`/api/league/team-players?teamName=${encodeURIComponent(teamName)}`);
        const data = await response.json();
        setPlayers(data.players || []);
        
        // Fetch manager info from profiles if available
        if (isSupabaseConfigured()) {
          const supabase = getSupabase();
          if (supabase) {
            const { data: prof } = await supabase
              .from('profiles')
              .select('id, manager_name, stadium_name, reputation')
              .eq('team_name', teamName)
              .single();
          
          if (prof) {
            setTeamData({
              manager: prof.manager_name || 'Bilinmiyor',
              stadium: prof.stadium_name || 'Siyah Beyaz Arena',
              reputation: prof.reputation || 75,
              form: ['W', 'D', 'W', 'W', 'L'],
              id: prof.id
            });
          } else {
            setTeamData({
              manager: 'Bilinmiyor',
              stadium: 'Siyah Beyaz Arena',
              reputation: 75,
              form: ['W', 'D', 'W', 'W', 'L']
            });
          }
        }
      } else {
        setTeamData({
            manager: 'Bilinmiyor',
            stadium: 'Siyah Beyaz Arena',
            reputation: 75,
            form: ['W', 'D', 'W', 'W', 'L']
          });
        }
        setLoading(false);
      } catch (e) {
        setLoading(false);
      }
    };
    fetchTeam();
  }, [teamName]);

  const handleTakeover = async () => {
    if (!profile) return;
    if (!confirm(`${teamName} takımının yönetimini devralmak istediğinize emin misiniz?`)) return;

    setTakeoverLoading(true);
    try {
      const supabase = getSupabase();
      if (!supabase) return;

      // 1. Update Profile Team Name
      const { data: updatedProfile, error: profileError } = await supabase
        .from('profiles')
        .update({ team_name: teamName })
        .eq('id', profile.id)
        .select()
        .single();

      if (profileError) throw profileError;

      // 2. Orphan old players (remove their profile_id)
      await supabase
        .from('players')
        .update({ profile_id: null })
        .eq('profile_id', profile.id);

      // 3. Claim new players (set their profile_id)
      await supabase
        .from('players')
        .update({ profile_id: profile.id })
        .eq('team_name', teamName);

      setProfile(updatedProfile);
      await refreshData();
      alert(`Tebrikler! Artık ${teamName} menajerisin.`);
      onClose();
    } catch (err) {
      console.error(err);
      alert('Devir sırasında hata oluştu.');
    } finally {
      setTakeoverLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
      />
      
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="w-full max-w-5xl bg-zinc-950 border border-white/10 rounded-[2rem] overflow-hidden relative z-10 flex flex-col max-h-[90vh]"
      >
        {/* Header Panel */}
        <div className="p-8 bg-zinc-900 border-b border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 blur-[100px] -translate-y-1/2 translate-x-1/2" />
          
          <div className="flex flex-col lg:flex-row justify-between gap-6 relative z-10">
            <div className="flex gap-6">
              <div className="w-20 h-20 bg-white/5 rounded-2xl flex items-center justify-center border border-white/5 shadow-2xl shrink-0">
                 <ShieldCheck className="text-red-600" size={40} />
              </div>
              <div className="space-y-1">
                <h2 className="text-3xl font-black italic tracking-tighter uppercase text-white">{teamName}</h2>
                <div className="flex flex-wrap gap-4 text-[10px] font-black uppercase text-white/40 tracking-widest">
                  <div className="flex items-center gap-1.5"><User size={12} className="text-red-500" /> {teamData?.manager || 'T.D.'}</div>
                  <div className="flex items-center gap-1.5"><MapPin size={12} className="text-red-500" /> {teamData?.stadium || 'Arena'}</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 self-end">
              {profile?.team_name !== teamName && (
                <button 
                  onClick={handleTakeover}
                  disabled={takeoverLoading}
                  className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-emerald-700 transition-all transform active:scale-95 disabled:opacity-50"
                >
                  {takeoverLoading ? 'DEVRALINIYOR...' : 'BU TAKIMI YÖNET'}
                </button>
              )}
              <button 
                onClick={async () => {
                  if (confirm(`${teamName} takımına 1 MG Coin karşılığında hazırlık maçı teklif etmek istiyor musunuz?`)) {
                    alert('Hazırlık maçı teklifiniz iletildi!');
                  }
                }}
                className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-red-700 transition-all transform active:scale-95"
              >
                <Zap size={14} /> HAZIRLIK MAÇI TEKLİF ET
              </button>
              <button 
                onClick={() => onMessage(teamData || { team_name: teamName })}
                className="flex items-center gap-2 px-6 py-3 bg-white text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-zinc-200 transition-all transform active:scale-95"
              >
                <Mail size={14} /> MESAJ GÖNDER
              </button>
              <button 
                onClick={onClose}
                className="flex items-center justify-center p-3 bg-red-600/20 text-red-500 rounded-xl hover:bg-red-600 hover:text-white transition-all transform active:scale-95"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="mt-8 flex gap-8 border-t border-white/5 pt-6 overflow-x-auto scrollbar-none">
             <div className="flex flex-col gap-1 shrink-0">
                <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">SON FORM</span>
                <div className="flex gap-1">
                  {teamData?.form.map((f: string, i: number) => (
                    <div key={i} className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black ${
                      f === 'W' ? 'bg-emerald-500 text-white' : f === 'L' ? 'bg-red-500 text-white' : 'bg-zinc-700 text-white'
                    }`}>{f}</div>
                  ))}
                </div>
             </div>
             <div className="flex flex-col gap-1 shrink-0">
                <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">KADRO GÜCÜ</span>
                <div className="flex items-center gap-2">
                   <div className="w-24 h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-red-600" style={{ width: '75%' }} />
                   </div>
                   <span className="text-[10px] font-mono font-bold text-white">75.4</span>
                </div>
             </div>
          </div>
        </div>

        {/* Squad Table */}
        <div className="flex-1 overflow-auto p-4 md:p-8 scrollbar-thin scrollbar-thumb-white/10">
           <div className="min-w-[800px]">
              <table className="w-full text-left border-separate border-spacing-y-2">
                 <thead>
                    <tr className="text-[10px] font-black uppercase text-white/30 tracking-widest text-center">
                       <th className="text-left pl-4 pb-4">OYUNCU</th>
                       <th className="pb-4">Klt</th>
                       <th className="pb-4">Klc</th>
                       <th className="pb-4">Tk</th>
                       <th className="pb-4">Pas</th>
                       <th className="pb-4">Şut</th>
                       <th className="pb-4">Kfa</th>
                       <th className="pb-4">Hız</th>
                       <th className="pb-4">Güç</th>
                       <th className="pb-4">Alg</th>
                       <th className="pb-4">Top</th>
                       <th className="pb-4">Tplm</th>
                       <th className="pb-4">İŞLEM</th>
                    </tr>
                 </thead>
                 <tbody>
                    {loading ? (
                      Array(10).fill(0).map((_, i) => (
                        <tr key={i} className="animate-pulse bg-white/5"><td colSpan={13} className="h-12 rounded-xl"></td></tr>
                      ))
                    ) : (
                      players.map(p => {
                        const attributes = [
                          p.rating,
                          p.goalkeeping,
                          p.defending,
                          p.passing,
                          p.shooting,
                          p.heading,
                          p.speed,
                          p.power,
                          p.vision,
                          p.control
                        ];
                        const total = attributes.reduce((a, b) => (a || 0) + (b || 0), 0);
                        return (
                          <tr 
                            key={p.id} 
                            onClick={() => onOffer(p)}
                            className="bg-white/5 border border-white/5 hover:bg-white/10 transition-all cursor-pointer group text-center"
                          >
                            <td className="py-4 pl-4 rounded-l-xl text-left">
                               <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-black flex items-center justify-center text-[10px] font-black text-red-500 border border-white/10">
                                     {p.position?.slice(0, 2) || '??'}
                                  </div>
                                  <span className="text-xs font-black uppercase text-white italic">{p.name}</span>
                               </div>
                            </td>
                            <td className="text-xs font-mono font-bold text-white">{p.rating}</td>
                            <td className="text-xs font-mono font-bold text-white/40">{p.position === 'GK' ? p.goalkeeping : '-'}</td>
                            <td className="text-xs font-mono font-bold text-white/60">{p.defending}</td>
                            <td className="text-xs font-mono font-bold text-white/60">{p.passing}</td>
                            <td className="text-xs font-mono font-bold text-white/60">{p.shooting}</td>
                            <td className="text-xs font-mono font-bold text-white/60">{p.heading}</td>
                            <td className="text-xs font-mono font-bold text-white/60">{p.speed}</td>
                            <td className="text-xs font-mono font-bold text-white/60">{p.power}</td>
                            <td className="text-xs font-mono font-bold text-white/60">{p.vision}</td>
                            <td className="text-xs font-mono font-bold text-white/60">{p.control}</td>
                            <td className="text-xs font-mono font-bold text-red-500">{Math.round(total)}</td>
                            <td className="pr-4 rounded-r-xl">
                               <button className="p-2 bg-white/5 rounded-lg group-hover:bg-red-600 group-hover:text-white transition-all text-white/20">
                                  <Zap size={14} />
                                </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                 </tbody>
              </table>
           </div>
        </div>

        <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-black/40 text-white/40 hover:text-white rounded-full transition-all">
          <X size={20} />
        </button>
      </motion.div>
    </div>
  );
}
