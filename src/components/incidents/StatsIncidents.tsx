import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsIncidents as Stats } from './types';

type Props = { version: number; general: boolean };

function Carte({ label, valeur, accent, alerte }: { label: string; valeur: number; accent: string; alerte?: boolean }) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${alerte && valeur > 0 ? 'text-red-600' : 'text-navy-700'}`}>{valeur}</p>
    </div>
  );
}

export default function StatsIncidents({ version, general }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_incidents').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Carte label="Mes signalements en cours" valeur={stats.mes_ouverts} accent="border-t-sky-500" />
      <Carte label="À confirmer par moi" valeur={stats.a_confirmer} accent="border-t-gold-500" alerte />
      {general && <Carte label="Incidents ouverts" valeur={stats.ouverts} accent="border-t-navy-700" />}
      {general && <Carte label="Incidents en cours" valeur={stats.en_cours} accent="border-t-sky-500" />}
      {general && <Carte label="Urgents non résolus" valeur={stats.urgents} accent="border-t-red-600" alerte />}
      {general && <Carte label="Résolus (30 jours)" valeur={stats.resolus_30j} accent="border-t-green-600" />}
    </div>
  );
      }
