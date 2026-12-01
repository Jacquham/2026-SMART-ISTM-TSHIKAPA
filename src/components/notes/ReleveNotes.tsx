import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_RESULTAT, type LigneReleve } from './types';

export default function ReleveNotes({ etudiantId }: { etudiantId: string }) {
  const [lignes, setLignes] = useState<LigneReleve[] | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('releve_etudiant', { p_etudiant: etudiantId }).then(({ data, error }) => {
      if (!actif) return;
      setLignes(error ? null : ((data as LigneReleve[] | null) ?? []));
    });
    return () => {
      actif = false;
    };
  }, [etudiantId]);

  if (lignes === null) return null;

  const credits = lignes.filter((l) => l.resultat === 'valide').reduce((total, l) => total + (l.credits ?? 0), 0);

  return (
    <div className="mt-4 rounded-lg bg-navy-50 p-3">
      <p className="text-sm font-semibold text-navy-800">Relevé de notes (notes validées par le jury)</p>
      <p className="text-xs text-slate-500">{credits} crédit(s) validé(s)</p>
      <ul className="mt-2 space-y-2">
        {lignes.length === 0 && <li className="text-sm text-slate-500">Aucune note validée pour le moment.</li>}
        {lignes.map((l) => (
          <li key={l.cours_id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-navy-800">{l.intitule}</p>
              <p className="text-xs text-slate-500">
                {l.code} · {l.semestre} · {l.annee_academique}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-sm font-bold text-navy-700">{l.note} / 20</p>
              <span className={l.resultat === 'valide' ? 'badge-ok' : 'badge-alerte'}>{LIBELLE_RESULTAT[l.resultat]}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
        }
