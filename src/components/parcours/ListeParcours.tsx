import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  COULEUR_SITUATION,
  LIBELLE_SITUATION,
  LIBELLE_TYPE,
  dateFr,
  situationDe,
  type Cible,
  type LigneSituation,
} from './types';

type Props = { version: number; onChoisir: (c: Cible) => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ListeParcours({ version, onChoisir }: Props) {
  const [terme, setTerme] = useState('');
  const [filtre, setFiltre] = useState('');
  const [liste, setListe] = useState<LigneSituation[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    let actif = true;
    const t = setTimeout(() => {
      supabase.rpc('situations_parcours', { p_terme: terme.trim() === '' ? null : terme.trim() }).then(({ data, error }) => {
        if (!actif) return;
        setChargement(false);
        if (error) {
          setErreur(true);
          return;
        }
        setErreur(false);
        setListe((data as LigneSituation[] | null) ?? []);
      });
    }, 300);
    return () => {
      actif = false;
      clearTimeout(t);
    };
  }, [terme, version]);

  const visibles = liste.filter((l) => filtre === '' || situationDe(l.type_evt) === filtre);

  return (
    <section className="space-y-4">
      <input aria-label="Rechercher un étudiant" placeholder="Nom ou matricule…" value={terme} onChange={(ev) => setTerme(ev.target.value)} className={champ} />
      <select aria-label="Filtrer par situation" value={filtre} onChange={(ev) => setFiltre(ev.target.value)} className={champ}>
        <option value="">Toutes les situations</option>
        {Object.entries(LIBELLE_SITUATION).map(([cle, texte]) => (
          <option key={cle} value={cle}>
            {texte}
          </option>
        ))}
      </select>

      {erreur && <p className="text-sm text-red-700">Parcours indisponibles : vérifiez vos droits.</p>}

      {chargement ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : visibles.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun étudiant avec un parcours enregistré.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">
            {visibles.length} étudiant(s){liste.length >= 300 ? ' (300 premiers : précisez la recherche)' : ''}
          </p>
          {visibles.map((l) => {
            const sit = situationDe(l.type_evt);
            return (
              <div key={l.etudiant_id} className="card space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-navy-800">{l.nom}</p>
                    <p className="text-xs text-slate-500">{[l.matricule, l.section_code, l.promotion].filter(Boolean).join(' · ')}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_SITUATION[sit]}`}>{LIBELLE_SITUATION[sit]}</span>
                </div>
                <p className="text-xs text-slate-600">
                  Dernier événement : {LIBELLE_TYPE[l.type_evt]} le {dateFr(l.date_effet)}
                  {l.annee ? ` · ${l.annee}` : ''}
                </p>
                <button type="button" onClick={() => onChoisir({ id: l.etudiant_id, nom: l.nom, matricule: l.matricule })} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                  Ouvrir le parcours
                </button>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}
