"use client";

import React, { useEffect, useState } from 'react';
import { getSupabase } from '@/lib/supabase';
import { Users, Database, AlertCircle, CheckCircle2, Loader2, Play } from 'lucide-react';

export default function SupabaseTestPage() {
  const [loading, setLoading] = useState(true);
  const [players, setPlayers] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("Checking connection...");

  useEffect(() => {
    async function checkData() {
      try {
        setLoading(true);
        setStatus("Fetching players...");
        
        const supabase = getSupabase();
        if (!supabase) {
          throw new Error("Supabase is not configured. Please check your environment variables.");
        }

        const { data: playersData, error: playersError } = await supabase
          .from('players')
          .select('*')
          .limit(10);

        if (playersError) throw playersError;
        setPlayers(playersData || []);

        setStatus("Fetching teams...");
        const { data: teamsData, error: teamsError } = await supabase
          .from('teams')
          .select('*')
          .limit(10);

        if (teamsError) {
          console.warn("Teams table might not exist or error:", teamsError.message);
        } else {
          setTeams(teamsData || []);
        }

        setStatus("Data check complete.");
      } catch (err: any) {
        console.error("Supabase Error:", err);
        setError(err.message || "Failed to fetch data");
        setStatus("Error occurred.");
      } finally {
        setLoading(false);
      }
    }

    checkData();
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-lg">
              <Database className="w-6 h-6 text-emerald-500" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Supabase Connection Test</h1>
          </div>
          <div className="px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full text-xs font-mono text-zinc-400">
            {status}
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-4">
            <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-bold text-red-500">Connection Error</h3>
              <p className="text-sm text-zinc-400">{error}</p>
              <p className="text-xs text-zinc-500 mt-2">
                Make sure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in your environment variables.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Players Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" />
                <h2 className="font-bold">Players Table</h2>
              </div>
              <span className="text-xs font-mono text-zinc-500">{players.length} items</span>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 text-zinc-700 animate-spin" />
              </div>
            ) : players.length > 0 ? (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                {players.map((player: any) => (
                  <div key={player.id} className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg text-sm flex justify-between items-center group hover:border-zinc-700 transition-colors">
                    <div className="font-medium text-zinc-300">
                      {player.name || player.first_name + ' ' + player.last_name || 'Unnamed Player'}
                    </div>
                    <div className="text-xs text-zinc-500 font-mono">
                      {player.overall || player.rating || 'N/A'} OVR
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-zinc-600 text-sm italic">
                No players found in database.
              </div>
            )}
          </div>

          {/* Teams Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-orange-400" />
                <h2 className="font-bold">Teams Table</h2>
              </div>
              <span className="text-xs font-mono text-zinc-500">{teams.length} items</span>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 text-zinc-700 animate-spin" />
              </div>
            ) : teams.length > 0 ? (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                {teams.map((team: any) => (
                  <div key={team.id} className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg text-sm flex justify-between items-center group hover:border-zinc-700 transition-colors">
                    <div className="font-medium text-zinc-300">{team.name || 'Unnamed Team'}</div>
                    <div className="text-xs text-zinc-500 font-mono uppercase">
                      {team.short_name || team.code || 'N/A'}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-zinc-600 text-sm italic">
                No teams found in database.
              </div>
            )}
          </div>
        </div>

        <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl text-[10px] text-zinc-500 font-mono uppercase tracking-widest text-center">
          Monitoring Status: {status} | Instance: Managerium Restore Service
        </div>
      </div>
    </div>
  );
}

function ShieldAlert({ className }: { className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  );
}
