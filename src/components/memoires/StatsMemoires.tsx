import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsMemoires as Stats } from './types';

function Carte({ label, valeur, accent, alerte }: { label: string; valeur: number; accent: string; alerte?: boolean }) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${alerte && valeur > 0 ? 'text-red-600' : 'text-navy-700'}`}>{valeur}</p>
    </div>
  );
}

export default function StatsMemoires({ version }: { version: number }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_memoires').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Carte label="Sujets à valider" valeur={stats.propositions} accent="border-t-gold-500" />
      <Carte label="En rédaction" valeur={stats.en_redaction} accent="border-t-sky-500" />
      <Carte label="Déposés" valeur={stats.deposes} accent="border-t-navy-700" />
      <Carte label="Soutenances à venir" valeur={stats.soutenances_a_venir} accent="border-t-green-600" />
      <Carte label="Résultats à enregistrer" valeur={stats.a_enregistrer} accent="border-t-red-600" alerte />
      <Carte label="Soutenus" valeur={stats.soutenus} accent="border-t-slate-400" />
    </div>
  );
}
