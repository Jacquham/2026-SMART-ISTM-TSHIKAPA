import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { fmt, type StatsPatrimoine as Stats } from './types';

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

export default function StatsPatrimoine({ version }: { version: number }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_patrimoine').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Carte label="Biens inventoriés" valeur={stats.total} accent="border-t-navy-700" />
        <Carte label="En service" valeur={stats.en_service} accent="border-t-green-600" />
        <Carte label="En réparation" valeur={stats.en_reparation} accent="border-t-gold-500" />
        <Carte label="À réparer" valeur={stats.a_reparer} accent="border-t-sky-500" alerte />
        <Carte label="Réformés ou perdus" valeur={stats.reformes} accent="border-t-red-600" />
        <Carte label="Entretiens en retard" valeur={stats.entretiens_en_retard} accent="border-t-red-600" alerte />
      </div>
      {stats.valeur.length > 0 && (
        <p className="rounded-lg bg-navy-50 px-3 py-2 text-sm text-navy-800">
          Valeur d'acquisition : {stats.valeur.map((v) => fmt(Number(v.total), v.devise)).join(' · ')}
        </p>
      )}
    </div>
  );
      }
