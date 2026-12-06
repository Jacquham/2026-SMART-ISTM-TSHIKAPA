import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { StatsAchats as Stats } from './types';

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

export default function StatsAchats({ version }: { version: number }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_achats_stock').then(({ data, error }) => {
      if (actif && !error) setStats(data as Stats);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Carte label="Demandes à valider" valeur={stats.demandes_en_attente} accent="border-t-gold-500" />
      <Carte label="À commander" valeur={stats.a_commander} accent="border-t-sky-500" />
      <Carte label="Commandées" valeur={stats.commandees} accent="border-t-navy-700" />
      <Carte label="Articles en stock" valeur={stats.articles} accent="border-t-green-600" />
      <Carte label="Sous le seuil d'alerte" valeur={stats.sous_seuil} accent="border-t-red-600" alerte />
      <Carte label="Fournisseurs actifs" valeur={stats.fournisseurs} accent="border-t-slate-400" />
    </div>
  );
}
