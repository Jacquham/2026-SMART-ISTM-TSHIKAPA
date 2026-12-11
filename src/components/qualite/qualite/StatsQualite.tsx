import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsQualite as Stats } from './types';

function Carte({ label, valeur, accent, alerte }: { label: string; valeur: number; accent: string; alerte?: boolean }) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${alerte && valeur > 0 ? 'text-red-600' : 'text-navy-700'}`}>{valeur}</p>
    </div>
  );
}

export default function StatsQualite({ version }: { version: number }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_qualite').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Carte label="Campagnes ouvertes" valeur={stats.campagnes_ouvertes} accent="border-t-navy-700" />
      <Carte label="Fiches d'évaluation" valeur={stats.fiches} accent="border-t-green-600" />
      <Carte label="Indicateurs suivis" valeur={stats.indicateurs} accent="border-t-sky-500" />
      <Carte label="Indicateurs hors cible" valeur={stats.hors_cible} accent="border-t-red-600" alerte />
      <Carte label="Plans d'amélioration ouverts" valeur={stats.plans_ouverts} accent="border-t-gold-500" />
      <Carte label="Plans en retard" valeur={stats.plans_en_retard} accent="border-t-red-600" alerte />
    </div>
  );
    }
