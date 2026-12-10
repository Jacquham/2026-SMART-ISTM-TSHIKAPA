import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsAgenda as Stats } from './types';

type Props = { version: number; confie: boolean; general: boolean };

function Carte({ label, valeur, accent, alerte }: { label: string; valeur: number; accent: string; alerte?: boolean }) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${alerte && valeur > 0 ? 'text-red-600' : 'text-navy-700'}`}>{valeur}</p>
    </div>
  );
}

export default function StatsAgenda({ version, confie, general }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_agenda').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Carte label="Événements dans les 30 jours" valeur={stats.evenements_30j} accent="border-t-navy-700" />
      <Carte label="Mes tâches à faire" valeur={stats.mes_a_faire} accent="border-t-gold-500" />
      <Carte label="Mes tâches en cours" valeur={stats.mes_en_cours} accent="border-t-sky-500" />
      <Carte label="Mes tâches en retard" valeur={stats.mes_en_retard} accent="border-t-red-600" alerte />
      {confie && <Carte label="Tâches confiées ouvertes" valeur={stats.confiees_ouvertes} accent="border-t-green-600" />}
      {confie && <Carte label="Confiées en retard" valeur={stats.confiees_en_retard} accent="border-t-red-600" alerte />}
      {general && <Carte label="Toutes les tâches ouvertes" valeur={stats.total_ouvertes} accent="border-t-slate-400" />}
      {general && <Carte label="Toutes en retard" valeur={stats.total_en_retard} accent="border-t-red-600" alerte />}
    </div>
  );
}
