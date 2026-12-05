import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsLabos as Stats } from './types';

function Carte({
  label,
  valeur,
  accent,
  alerte,
}: {
  label: string;
  valeur: number;
  accent: string;
  alerte?: boolean;
}) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${alerte && valeur > 0 ? 'text-red-600' : 'text-navy-700'}`}>{valeur}</p>
    </div>
  );
}

export default function StatsLabos({ version }: { version: number }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_labos').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Carte label="Laboratoires actifs" valeur={stats.laboratoires} accent="border-t-navy-700" />
      <Carte label="Équipements (quantité)" valeur={stats.equipements} accent="border-t-green-600" />
      <Carte label="En panne" valeur={stats.en_panne} accent="border-t-red-600" alerte />
      <Carte label="Hors service" valeur={stats.hors_service} accent="border-t-slate-400" />
      <Carte label="Pannes ouvertes" valeur={stats.pannes_ouvertes} accent="border-t-gold-500" alerte />
    </div>
  );
}
