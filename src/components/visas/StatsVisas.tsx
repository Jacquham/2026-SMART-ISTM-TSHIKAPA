import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsVisas as Stats } from './types';

type Props = { version: number; general: boolean };

function Carte({ label, valeur, accent, alerte }: { label: string; valeur: number; accent: string; alerte?: boolean }) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${alerte && valeur > 0 ? 'text-red-600' : 'text-navy-700'}`}>{valeur}</p>
    </div>
  );
}

export default function StatsVisas({ version, general }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_visas').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {general && <Carte label="Demandes à viser" valeur={stats.a_viser} accent="border-t-gold-500" />}
      {general && <Carte label="Date limite dépassée" valeur={stats.en_retard} accent="border-t-red-600" alerte />}
      {general && <Carte label="Visés (30 jours)" valeur={stats.vises_30j} accent="border-t-green-600" />}
      {general && <Carte label="Refusés (30 jours)" valeur={stats.refuses_30j} accent="border-t-slate-400" />}
      <Carte label="Mes demandes en cours" valeur={stats.mes_en_cours} accent="border-t-sky-500" />
      <Carte label="Compléments à apporter" valeur={stats.a_completer} accent="border-t-red-600" alerte />
    </div>
  );
                    }
