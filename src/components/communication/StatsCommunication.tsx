import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsCommunication as Stats } from './types';

type Props = {
  version: number;
  // Seuls la cellule communication et le DG voient les brouillons et les demandes à valider.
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

export default function StatsCommunication({ version, detail }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_communication').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Carte label="Communications publiées" valeur={stats.publiees} accent="border-t-green-600" />
      <Carte label="Événements à venir" valeur={stats.evenements_a_venir} accent="border-t-sky-500" />
      {detail && <Carte label="À valider" valeur={stats.a_valider} accent="border-t-gold-500" alerte />}
      {detail && <Carte label="Brouillons" valeur={stats.brouillons} accent="border-t-slate-400" />}
    </div>
  );
}
