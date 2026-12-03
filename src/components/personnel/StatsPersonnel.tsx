import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsPersonnel as Stats } from './types';

function Carte({ label, valeur, accent }: { label: string; valeur: number; accent: string }) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-navy-700">{valeur}</p>
    </div>
  );
}

export default function StatsPersonnel({ version }: { version: number }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_personnel').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Carte label="Effectif" valeur={stats.effectif} accent="border-t-navy-700" />
      <Carte label="Actifs" valeur={stats.actifs} accent="border-t-green-600" />
      <Carte label="Suspendus" valeur={stats.suspendus} accent="border-t-red-600" />
      <Carte label="En congé aujourd'hui" valeur={stats.en_conge} accent="border-t-sky-500" />
      <Carte label="Demandes en attente" valeur={stats.demandes_en_attente} accent="border-t-gold-500" />
      <Carte label="Absences du mois" valeur={stats.absences_mois} accent="border-t-gold-500" />
    </div>
  );
        }
