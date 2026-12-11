import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsParcours as Stats } from './types';

function Carte({ label, valeur, accent }: { label: string; valeur: number; accent: string }) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-navy-700">{valeur}</p>
    </div>
  );
}

export default function StatsParcours({ version }: { version: number }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_parcours').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Carte label="Étudiants suivis" valeur={stats.suivis} accent="border-t-navy-700" />
      <Carte label="Inscrits" valeur={stats.inscrits} accent="border-t-green-600" />
      <Carte label="Suspendus" valeur={stats.suspendus} accent="border-t-gold-500" />
      <Carte label="Abandons" valeur={stats.abandons} accent="border-t-red-600" />
      <Carte label="Transférés" valeur={stats.transferes} accent="border-t-slate-400" />
      <Carte label="Diplômés" valeur={stats.diplomes} accent="border-t-sky-500" />
    </div>
  );
        }
