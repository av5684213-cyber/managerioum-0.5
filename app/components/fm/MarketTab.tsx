'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, 
  Search, 
  Handshake, 
  TrendingUp, 
  AlertCircle,
  CheckCircle2,
  XCircle,
  Building2,
  DollarSign,
  Star,
  Users,
  Wallet
} from 'lucide-react';
import { useFM } from '@/lib/fm/GameContext';
import { Player, Sponsor } from '@/lib/fm/types';
import { formatCurrency } from '@/lib/fm/valuation';
import { toTitleCase } from '@/lib/fm/ui-helpers';

export default function MarketTab() {
  const { league, profile, negotiatePurchase, addSponsor } = useFM();
  const [activeSubTab, setActiveSubTab] = useState<'transfers' | 'sponsors'>('transfers');
  const [searchTerm, setSearchTerm] = useState('');
  const [negotiatingPlayer, setNegotiatingPlayer] = useState<Player | null>(null);
  const [offerAmount, setOfferAmount] = useState<number>(0);
  const [negotiationResult, setNegotiationResult] = useState<{ success: boolean; message: string; counterOffer?: number } | null>(null);

  const availablePlayers = useMemo(() => {
    // Only show players NOT in our squad (league state has everyone)
    // Filter by search term
    return league.filter((p: Player) => 
      !p?.club?.includes(profile?.team_name || '') && 
      (p?.name || '').toLowerCase().includes(searchTerm.toLowerCase())
    ).slice(0, 50); // Limit to 50 for performance
  }, [league, profile?.team_name, searchTerm]);

  const handleOpenNegotiation = (player: Player) => {
    setNegotiatingPlayer(player);
    setOfferAmount(player.market_value);
    setNegotiationResult(null);
  };

  const handleNegotiate = async () => {
    if (!negotiatingPlayer) return;
    const res = await negotiatePurchase(negotiatingPlayer, offerAmount);
    setNegotiationResult({
      success: res.success,
      message: res.reason || (res.success ? 'Anlaşma sağlandı!' : 'Hata oluştu'),
      counterOffer: res.counterOffer
    });
    if (res.success) {
      setTimeout(() => setNegotiatingPlayer(null), 2000);
    }
  };

  // Mock sponsors for now
  const availableSponsors: Sponsor[] = [
    { id: 'sp1', name: 'Global Airlines', type: 'Main', weeklyPayment: 2500000, duration: 30, remainingDays: 30, bonus: { type: 'champion', amount: 10000000 } },
    { id: 'sp2', name: 'Tech Giant', type: 'Sleeve', weeklyPayment: 750000, duration: 30, remainingDays: 30 },
    { id: 'sp3', name: 'Arena X', type: 'Stadium', weeklyPayment: 1500000, duration: 60, remainingDays: 60 },
    { id: 'sp4', name: 'Local Bank', type: 'Global', weeklyPayment: 500000, duration: 15, remainingDays: 15 }
  ];

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10">
            <ShoppingBag className="text-white" size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white">YÖNETİM & TİCARET</h2>
            <p className="text-[10px] text-white/40 font-black uppercase tracking-widest">Transferler ve Sponsorluk Anlaşmaları</p>
          </div>
        </div>

        <div className="flex p-1 bg-white/5 rounded-xl border border-white/10">
          <button 
            onClick={() => setActiveSubTab('transfers')}
            className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeSubTab === 'transfers' ? 'bg-white text-black' : 'text-white/40 hover:text-white'}`}
          >
            Transfer Pazarı
          </button>
          <button 
            onClick={() => setActiveSubTab('sponsors')}
            className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeSubTab === 'sponsors' ? 'bg-white text-black' : 'text-white/40 hover:text-white'}`}
          >
            Sponsorluklar
          </button>
        </div>
      </div>

      {activeSubTab === 'transfers' ? (
        <div className="space-y-6">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
            <input 
              type="text" 
              placeholder="OYUNCU ARA..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-xs font-black uppercase tracking-widest focus:outline-none focus:border-white/30 transition-all"
            />
          </div>

          {/* Player Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availablePlayers.map((player: Player) => (
              <motion.div 
                key={player.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="fm-card p-5 group hover:border-white/20"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="text-sm font-black italic uppercase tracking-tighter text-white">{toTitleCase(player.name)}</h4>
                    <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest">{player.position} • {player.age} YAŞ • {player.nation}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">{formatCurrency(player.market_value)}</p>
                    <p className="text-[9px] text-white/20 uppercase font-bold">Pazar Değeri</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                  <div className="bg-white/5 p-2 rounded-lg">
                    <p className="text-[8px] text-white/30 uppercase font-black">Rating</p>
                    <p className="text-xs font-black text-white">{player.rating}</p>
                  </div>
                  <div className="bg-white/5 p-2 rounded-lg">
                    <p className="text-[8px] text-white/30 uppercase font-black">{player.position === 'GK' ? 'Klc' : 'Sav'}</p>
                    <p className="text-xs font-black text-white">{player.position === 'GK' ? (player.goalkeeping || 0) : (player.defending || 0)}</p>
                  </div>
                  <div className="bg-white/5 p-2 rounded-lg">
                    <p className="text-[8px] text-white/30 uppercase font-black">Pot.</p>
                    <p className="text-xs font-black text-emerald-500">{player.potential}</p>
                  </div>
                </div>

                <button 
                  onClick={() => handleOpenNegotiation(player)}
                  className="w-full py-3 bg-white/5 group-hover:bg-white group-hover:text-black rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                >
                  <Handshake size={14} /> GÖRÜŞMELERE BAŞLA
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Active Sponsors */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-white/30 px-2">AKTİF ANLAŞMALAR</h3>
            {profile?.sponsors && profile.sponsors.length > 0 ? (
               profile.sponsors.map((s: Sponsor) => (
                 <div key={s.id} className="fm-card p-6 border-l-4 border-l-emerald-500">
                    <div className="flex justify-between items-center">
                       <div>
                          <p className="text-[10px] text-emerald-400 font-black uppercase tracking-widest mb-1">{s.type} SPONSOR</p>
                          <h4 className="text-lg font-black italic uppercase tracking-tighter text-white">{s.name}</h4>
                          <p className="text-xs text-white/40 font-bold uppercase tracking-widest">Kalan Süre: {s.remainingDays} Gün</p>
                       </div>
                       <div className="text-right">
                          <p className="text-xl font-black text-white italic">{formatCurrency(s.weeklyPayment)}</p>
                          <p className="text-[9px] text-white/20 font-black uppercase">HAFTALIK ÖDEME</p>
                       </div>
                    </div>
                 </div>
               ))
            ) : (
              <div className="fm-card p-10 text-center opacity-40 italic text-xs uppercase tracking-widest">Aktif sponsorunuz bulunmuyor.</div>
            )}
          </div>

          {/* Available Offers */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-white/30 px-2">YENİ TEKLİFLER</h3>
            {availableSponsors.filter(as => !profile?.sponsors?.some(ps => ps.id === as.id)).map((s) => (
               <div key={s.id} className="fm-card p-6 hover:bg-white/5 transition-all group">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                       <h4 className="text-lg font-black italic tracking-tighter text-white uppercase">{s.name}</h4>
                       <span className="text-[8px] bg-white text-black px-2 py-0.5 rounded font-black uppercase tracking-widest">{s.type}</span>
                    </div>
                    <Building2 className="text-white/10 group-hover:text-white/30 transition-colors" size={32} />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                       <p className="text-[8px] text-white/30 font-black uppercase mb-1">HAFTALIK</p>
                       <p className="text-sm font-black text-emerald-400">{formatCurrency(s.weeklyPayment)}</p>
                    </div>
                    <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                       <p className="text-[8px] text-white/30 font-black uppercase mb-1">SÜRE</p>
                       <p className="text-sm font-black text-white">{s.duration} GÜN</p>
                    </div>
                  </div>

                  <button 
                    onClick={() => addSponsor(s)}
                    disabled={profile?.sponsors?.some(ps => ps.type === s.type)}
                    className="w-full py-3 bg-white text-black rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-black"
                  >
                    {profile?.sponsors?.some(ps => ps.type === s.type) ? 'KONTENJAN DOLU' : 'SÖZLEŞMEYİ İMZALA'}
                  </button>
               </div>
            ))}
          </div>
        </div>
      )}

      {/* Negotiation Modal */}
      <AnimatePresence>
        {negotiatingPlayer && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setNegotiatingPlayer(null)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-zinc-900 border border-white/10 rounded-[40px] p-8 overflow-hidden shadow-2xl"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center text-white border border-white/10">
                  <Users size={28} />
                </div>
                <div>
                   <h3 className="text-2xl font-black italic tracking-tighter text-white uppercase">{toTitleCase(negotiatingPlayer.name)}</h3>
                   <p className="text-[10px] text-white/40 font-black uppercase tracking-widest">Transfer Görüşmeleri</p>
                </div>
              </div>

              {!negotiationResult ? (
                <div className="space-y-6">
                  <div className="bg-white/5 p-6 rounded-3xl border border-white/5">
                    <div className="flex justify-between items-center mb-4">
                       <p className="text-xs font-black uppercase tracking-widest text-white/40">Market Değeri</p>
                       <p className="text-xl font-black text-white italic">{formatCurrency(negotiatingPlayer.market_value)}</p>
                    </div>
                    <div className="space-y-3">
                       <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Teklif Miktarı (TL)</p>
                       <input 
                         type="number"
                         value={offerAmount}
                         onChange={(e) => setOfferAmount(Number(e.target.value))}
                         className="w-full bg-black/50 border border-white/10 rounded-xl p-4 text-lg font-black text-emerald-400 focus:outline-none focus:border-emerald-500 transition-all"
                       />
                       <div className="flex gap-2">
                          {[0.8, 1.0, 1.2, 1.5].map(mult => (
                            <button 
                              key={mult}
                              onClick={() => setOfferAmount(Math.round(negotiatingPlayer.market_value * mult))}
                              className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-[9px] font-black uppercase tracking-tighter rounded-lg border border-white/5 transition-all"
                            >
                              %{mult * 100}
                            </button>
                          ))}
                       </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-center">
                     <div className="bg-black/30 p-4 rounded-2xl">
                        <DollarSign className="mx-auto mb-2 text-white/20" size={16} />
                        <p className="text-[9px] font-black text-white/40 uppercase mb-1">Maliyet Tahmini</p>
                        <p className="text-sm font-black text-white">{formatCurrency(offerAmount * 1.08)}</p>
                     </div>
                     <div className="bg-black/30 p-4 rounded-2xl">
                        <Wallet className="mx-auto mb-2 text-white/20" size={16} />
                        <p className="text-[9px] font-black text-white/40 uppercase mb-1">Bütçen</p>
                        <p className="text-sm font-black text-emerald-400">{formatCurrency(profile?.money || 0)}</p>
                     </div>
                  </div>

                  <button 
                    onClick={handleNegotiate}
                    className="w-full py-5 bg-white text-black rounded-[20px] text-xs font-black uppercase tracking-[0.2em] hover:bg-emerald-500 hover:text-white transition-all transform active:scale-95 shadow-xl"
                  >
                    TEKLİFİ GÖNDER
                  </button>
                </div>
              ) : (
                <div className="text-center space-y-6 py-8">
                   {negotiationResult.success ? (
                     <motion.div initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="space-y-4">
                        <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto">
                           <CheckCircle2 className="text-emerald-500" size={48} />
                        </div>
                        <h4 className="text-2xl font-black italic text-white uppercase tracking-tighter">HOŞ GELDİN {negotiatingPlayer.name.split(' ')[0]}!</h4>
                        <p className="text-xs text-white/40 font-bold uppercase tracking-widest">{negotiationResult.message}</p>
                     </motion.div>
                   ) : (
                     <motion.div initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="space-y-4">
                        <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto">
                           <XCircle className="text-red-500" size={48} />
                        </div>
                        <h4 className="text-2xl font-black italic text-white uppercase tracking-tighter">TEKLİF REDDEDİLDİ</h4>
                        <p className="text-xs text-white/40 font-bold uppercase tracking-widest">{negotiationResult.message}</p>
                        {negotiationResult.counterOffer && (
                           <button 
                             onClick={() => {
                               setOfferAmount(negotiationResult.counterOffer!);
                               setNegotiationResult(null);
                             }}
                             className="px-6 py-2 bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-emerald-600 transition-all"
                           >
                             Karşı Teklifi Kabul Et
                           </button>
                        )}
                        <br />
                        <button 
                          onClick={() => setNegotiationResult(null)}
                          className="text-[10px] font-black text-white/20 uppercase hover:text-white transition-colors"
                        >
                          TEKRAR DENE
                        </button>
                     </motion.div>
                   )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
