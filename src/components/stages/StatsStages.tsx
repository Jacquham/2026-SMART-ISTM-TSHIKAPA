import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsStages as Stats } from './types';

function Carte({ label, valeur, accent, alerte }: { label: string; valeur: number; accent: string; alerte?: boolean }) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${alerte && valeur > 0 ? 'text-red-600' : 'text-navy-700'}`}>{valeur}</p>
    </div>
  );
}

export default function StatsStages({ version }: { version: number }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_stages').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Carte label="Stages planifiés" valeur={stats.planifies} accent="border-t-sky-500" />
      <Carte label="Stages en cours" valeur={stats.en_cours} accent="border-t-navy-700" />
      <Carte label="À clôturer" valeur={stats.a_cloturer} accent="border-t-gold-500" alerte />
      <Carte label="Stages terminés" valeur={stats.termines} accent="border-t-green-600" />
      <Carte label="Lieux actifs" valeur={stats.lieux_actifs} accent="border-t-slate-400" />
      <Carte label="Conventions à renouveler" valeur={stats.conventions_a_renouveler} accent="border-t-red-600" alerte />
    </div>
  );
    }
