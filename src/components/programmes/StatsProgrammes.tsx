import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsProgrammes as Stats } from './types';

type Props = {
  version: number;
  // Seul le SGAC voit les brouillons, qui lui sont réservés.
  detail: boolean;
};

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

export default function StatsProgrammes({ version, detail }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_programmes').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Carte label="Programmes validés" valeur={stats.programmes_valides} accent="border-t-green-600" />
      <Carte label="Unités d'enseignement" valeur={stats.ue} accent="border-t-navy-700" />
      <Carte label="Supports de cours" valeur={stats.supports} accent="border-t-sky-500" />
      <Carte label="Semestres hors de 30 crédits" valeur={stats.semestres_hors_norme} accent="border-t-red-600" alerte />
      {detail && <Carte label="Brouillons" valeur={stats.brouillons} accent="border-t-gold-500" />}
    </div>
  );
      }
