import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

type Ligne = {
  service: string;
  effectif: number;
  actifs: number;
  suspendus: number;
  en_conge: number;
  net_usd: number;
  net_cdf: number;
};

const fmt = (n: number, devise: string): string =>
  `${Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${devise}`;

export default function StatsParService({ version }: { version: number }) {
  const [lignes, setLignes] = useState<Ligne[] | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    let actif = true;
    supabase.rpc('statistiques_par_service').then(({ data, error }) => {
      if (!actif) return;
      if (error) {
        setErreur(true);
        return;
      }
      setErreur(false);
      setLignes((data as Ligne[] | null) ?? []);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (erreur) return <p className="text-sm text-red-700">Statistiques indisponibles : vérifiez vos droits.</p>;
  if (!lignes) return <p className="text-sm text-slate-500">Chargement…</p>;
  if (lignes.length === 0) return <p className="text-sm text-slate-500">Aucun agent enregistré.</p>;

  return (
    <div className="space-y-3">
      {lignes.map((l) => (
        <div key={l.service} className="card space-y-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-navy-800">{l.service}</p>
            <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold text-navy-700">
              Effectif : {l.effectif}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs text-slate-600">
            <p>
              <span className="block text-lg font-bold text-green-700">{l.actifs}</span>
              Actifs
            </p>
            <p>
              <span className="block text-lg font-bold text-red-700">{l.suspendus}</span>
              Suspendus
            </p>
            <p>
              <span className="block text-lg font-bold text-sky-600">{l.en_conge}</span>
              En congé
            </p>
          </div>
          {(Number(l.net_usd) > 0 || Number(l.net_cdf) > 0) && (
            <p className="text-xs text-slate-600">
              Net validé du mois :{' '}
              {[Number(l.net_usd) > 0 ? fmt(l.net_usd, 'USD') : null, Number(l.net_cdf) > 0 ? fmt(l.net_cdf, 'CDF') : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </div>
      ))}
    </div>
  );
                }
