import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsDocuments as Stats } from './types';

type Props = { version: number; detail: boolean };

function Carte({ label, valeur, accent, alerte }: { label: string; valeur: number; accent: string; alerte?: boolean }) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${alerte && valeur > 0 ? 'text-red-600' : 'text-navy-700'}`}>{valeur}</p>
    </div>
  );
}

export default function StatsDocuments({ version, detail }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_documents').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Carte label="Documents actifs" valeur={stats.actifs} accent="border-t-green-600" />
      <Carte label="Documents archivés" valeur={stats.archives} accent="border-t-navy-700" />
      {detail && <Carte label="Délai échu : à examiner" valeur={stats.a_examiner} accent="border-t-gold-500" alerte />}
      {detail && <Carte label="Destructions à autoriser" valeur={stats.destruction_proposee} accent="border-t-red-600" alerte />}
      {detail && <Carte label="Documents détruits" valeur={stats.detruits} accent="border-t-slate-400" />}
    </div>
  );
                   }
